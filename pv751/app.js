/* Ascend UI */
(function () {
  'use strict';
  var E = window.Engine, Art = window.Art;
  var Native = window.AndroidSystem || null;
  var $ = function (sel) { return document.querySelector(sel); };

  // ---------- persistence ----------
  function load() {
    var raw = '';
    try { raw = Native ? Native.loadState() : (localStorage.getItem('ascendWeb1') || ''); } catch (e) { raw = ''; }
    if (!raw) {
      try { raw = localStorage.getItem('ascendWeb1') || ''; } catch (e) { raw = ''; }
    }
    var s = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    return E.migrate(s);
  }
  var S = load();
  // v5.0: the phone syncs in the background with a hidden copy of the app. If it changed your save while this copy
  // was sitting in the background, reload instead of writing over it.
  var IS_BG = false, bgRev0 = 0;
  try { IS_BG = !!(Native && Native.isBg && Native.isBg()); } catch (e) { }
  function bgRev() { try { return Native && Native.bgRev ? Native.bgRev() : 0; } catch (e) { return 0; } }
  bgRev0 = bgRev();
  function staleSave() { if (IS_BG) return false; if (bgRev() !== bgRev0) { try { location.reload(); } catch (e) { } return true; } return false; }
  // v4.0: spirit nicknames. Screens that show a spirit's name use its nickname; the species name stays in F.species.
  var _allyForm = E.allyForm;
  E.allyForm = function (id, lvl) {
    var F = _allyForm(id, lvl), o = S && S.allies && S.allies[id];
    if (o && o.nick) { var G = {}; for (var k in F) G[k] = F[k]; G.species = F.name; G.name = o.nick; return G; }
    return F;
  };
  E.hooks.ensure(S);
  var ui = { tab: 'quests', battle: null, bsub: null, target: 0, showOther: false, logSeen: 0, pendingOrders: null, lastClip: '' };

  function save() {
    if (staleSave()) return;
    try { if (E.markDay) E.markDay(S); } catch (e) { }
    var json = JSON.stringify(S);
    try { if (Native) Native.saveState(json); } catch (e) { }
    try { localStorage.setItem('ascendWeb1', json); } catch (e) { }
    try { if (Native) Native.saveReminders(JSON.stringify(E.reminderList(S))); } catch (e) { }
    scheduleWidget();
    if (typeof scheduleReport === 'function') scheduleReport();
  }
  // Home screen widget: a small summary, sent a moment after changes settle.
  var widgetTimer = null;
  function scheduleWidget() {
    if (!Native || typeof Native.saveWidget !== 'function') return;
    clearTimeout(widgetTimer);
    widgetTimer = setTimeout(function () {
      try {
        var p = S.player;
        Native.saveWidget(JSON.stringify({
          name: p.name || 'Hunter', level: p.level, rank: rankName(), cls: E.className ? E.className(S) : 'Hunter',
          xp: p.xp, xpNeed: E.xpNeeded(p.level), points: p.points, stats: p.stats, streak: p.streak,
          crystals: p.crystals, energy: p.energy, maxEnergy: E.MAX_ENERGY, enAt: p.enAt || 0, enMin: E.ENERGY_REGEN_MIN, shards: p.shards || 0, potions: p.potions, steps: widgetSteps(),
          event: S.event ? { title: S.event.title, end: S.event.end, done: !!S.event.done } : null,
          hunt: huntSummary(), tonight: tonightSummary(), face: faceFile(), look: uiLook(), binders: bindersWatch()
        }));
      } catch (e) { }
    }, 800);
  }
  // v8.2: art file names for the widget and the watch (they carry the same pictures). '' where the art is still a placeholder.
  function artFile(sp) { var u = sp && sp.painted ? String(sp.fb || sp.url || '') : ''; var m = /img\/(spirits\/[^.\/]+)\.webp$/.exec(u); return m ? m[1] : ''; }
  function faceFile() { var id = portraitId(); return id === 'original' ? 'hero/face' : 'hero/portraits/' + id; }
  function uiLook() { return (S.settings && S.settings.look) || 'lantern'; }
  function bindersWatch() {
    try {
      if (!E.binderList) return null;
      var met = E.binderList(S).filter(function (b) { return b.met; });
      if (!met.length) return null;
      return { crests: E.binderCrests(S), bonus: +(E.binderCrests(S) * 0.25).toFixed(2), lseals: S.player.lseals | 0, met: met.map(function (b) { return { n: b.name, c: b.crest | 0, col: b.color }; }) };
    } catch (e) { return null; }
  }
  // v7.7: Tonight for the widget and the watch: quests done, charge, chest, and what each open quest pays
  function tonightSummary() {
    try {
      var today = E.dayKey(), c = E.questCharge(S, today), nc = E.nightlyChest(S), claimed = S.bonusDay === today;
      var pay = {};
      E.todaysQuests(S, today).forEach(function (q) { var r = E.questPayout(S, q.rank); pay[q.id] = [r.xp, r.cr, q.steps ? 's' : q.timer ? 't' : '']; });
      return { done: c.done, total: c.total, rest: !!c.rest, claimed: claimed, streak: S.player.streak || 0, ends: fmtHour(E.dayEnd()), endAt: E.dayEnd(),
        charge: { n: c.n, max: c.max, pct: c.rewardPct, next: c.n < c.max && !c.rest ? c.nextRewardPct : 0, catchPct: c.catchPct },
        chest: { cr: nc.cr, xp: nc.xp }, pay: pay, notes: !(S.settings && S.settings.proofs === false) };
    } catch (e) { return null; }
  }
  // v7.7: completions tapped on the home screen widget wait in the app until it opens (or the background copy runs)
  function widgetDonePoll() {
    if (!Native || typeof Native.takeWidgetDone !== 'function') return;
    var raw = ''; try { raw = Native.takeWidgetDone() || ''; } catch (e) { return; }
    if (!raw) return;
    var list = []; try { list = JSON.parse(raw); } catch (e) { return; }
    var today = E.dayKey(), done = [];
    list.forEach(function (o) {
      if (!o || (o.day && o.day !== today)) return;
      var q = S.quests.filter(function (x) { return x.id === o.id; })[0];
      if (!q || E.isDoneToday(q, today)) return;
      var evs = E.completeQuest(S, q.id, today);
      done.push(q.title);
      handleEvents(evs.filter(function (e) { return e.type !== 'quest'; }));
    });
    if (!done.length) return;
    save();
    if (!ui.battle && !modalStack.length) render();
    if (!IS_BG) toast('From your widget: ' + done.join(', '));
    checkProgress();
  }
  // v3.9: a short summary of the Hunt side (Gate run, party, map, who is in town) for the widget and the watch.
  function huntSummary() {
    try {
      var p = S.player, out = {};
      var run = S.dungeon;
      if (run) {
        var pr = E.dungeonProgress(S), d = E.derived(S), g = E.GATES[run.gi];
        out.run = { gate: g.name, hard: !!run.hard, room: pr.room, of: pr.of, hp: Math.round(run.hp / d.maxHp * 100), mp: Math.round(run.mp / d.maxMp * 100) };
      }
      var nextG = null, cleared = 0;
      E.GATES.forEach(function (g) { if (g.secret) return; var gk = g.key || g.rank; if (p.firstClears[gk]) cleared++; else if (!nextG) nextG = g; });
      out.gates = { cleared: cleared, total: E.GATES.filter(function (g) { return !g.secret; }).length, next: nextG ? nextG.name : '', nextLv: nextG ? E.showLv(nextG.rec) : 0 };
      var party = (E.ensureParty(S).ids || []).filter(function (id) { return S.allies[id]; }).slice(0, E.partySlots(S));
      out.party = party.map(function (id) { var a = S.allies[id], df = E.allyDef(id); var F = E.allyFormA ? E.allyFormA(id, a) : null; return { name: (a.nick || (F && F.name) || E.allyForm(id, a.lvl).name), lvl: a.lvl, el: df.el, tier: a.tier || 0, a: artFile(spiritArt(id, a.stage | 0)) }; });
      out.spirits = Object.keys(S.allies || {}).filter(function (id) { return S.allies[id] && E.allyDef(id); }).length;
      if (E.worldEnsure) {
        var w = E.worldEnsure(S), reg = E.worldRegion(w.y, w.x), disc = E.worldDiscovered(S);
        out.map = { region: reg.name, found: disc.found, total: disc.total, chests: disc.chests, chestTotal: disc.chestTotal, seals: p.seals || 0 };
        if (E.fieldAbilities) out.field = E.fieldAbilities(S).filter(function (f) { return f.learned; }).map(function (f) { return f.passive ? f.name : f.name + ' ' + f.left + '/' + f.uses; });
      }
      var alerts = [];
      var vi = E.visitorInfo(S); if (vi) alerts.push(vi.v.name + ' is in town');
      if (E.gatesInfo && S.world) { var gin = E.gatesInfo(S); gin.breaks.forEach(function (b) { alerts.push('Dungeon break in ' + b.region + ' (' + b.left + ' packs left)'); }); gin.rifts.filter(function (r) { return r.unstable && r.seen; }).forEach(function (r) { alerts.push(E.GATES[r.gi].name + ' breaks in ' + Math.max(1, Math.round(r.left / 3600000)) + 'h'); }); }
      var hr = E.havenReady(S); if (hr) alerts.push(hr + ' Veyl quest' + (hr > 1 ? 's' : '') + ' ready to turn in');
      out.alerts = alerts;
      return out;
    } catch (e) { return null; }
  }
  // v5.0: extra cards for the watch. The watch shows any card in this list, so new things reach it without a watch update.
  // v5.3.1: the codex for the watch app (same Mythos the phone codex shows; unfound secrets stay hidden)
  function codexWatch() {
    var list = E.ALLIES.filter(function (a) { return !a.secret || S.allies[a.id]; }), own = 0, out = [], where = {};
    try { if (E.areaCounts) E.areaCounts(S).forEach(function (R) { R.zones.forEach(function (z) { z.ids.forEach(function (id) { (where[id] = where[id] || []).push(cap1(z.name) === R.name ? R.name : R.name + ' \u00B7 ' + cap1(z.name)); }); }); }); } catch (x) { }
    list.forEach(function (a) {
      var o = S.allies[a.id], e = { id: a.id, el: a.el, r: a.rarity, lg: a.legend || a.mythic ? 1 : 0 };
      if (o) {
        own++; var F = E.allyFormA(a.id, o);
        e.n = (o.nick || F.name); e.b = a.name; e.lv = o.lvl | 0; e.st = o.stage | 0; e.role = a.role || '';
        var t = ''; try { t = formLore(a.id, F) || ''; } catch (x) { }
        t = String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (t.length > 160) t = t.slice(0, 157).replace(/\s\S*$/, '') + '\u2026';
        e.t = t;
      } else e.n = a.name;
      try { e.a = artFile(o ? spiritArt(a.id, o.stage | 0) : spiritArt0(a.id, 0)); } catch (x) { }
      if (where[a.id]) e.w = where[a.id].slice(0, 4);
      out.push(e);
    });
    return { found: own, total: list.length, list: out };
  }
  // v7.7: the habitat locator for the watch: every region with its caught count, each area with who you still need
  function areasWatch() {
    if (!E.areaCounts) return null;
    return E.areaCounts(S).map(function (R) {
      var locked = E.landOpen && R.land && !E.landOpen(S, R.land);
      return { n: R.name, c: R.caught, t: R.total, lk: locked ? 1 : 0, lv: R.lvl ? E.showLv(R.lvl[0]) + '\u2013' + E.showLv(R.lvl[1]) : '',
        z: R.zones.map(function (z) { return { n: cap1(z.name), c: z.caught, t: z.total, m: z.ids.filter(function (id) { return !S.allies[id]; }).slice(0, 12).map(function (id) { return (E.allyDef(id) || {}).name; }), ma: z.ids.filter(function (id) { return !S.allies[id]; }).slice(0, 12).map(function (id) { try { return artFile(spiritArt0(id, 0)); } catch (x) { return ''; } }) }; }) };
    });
  }
  function watchCards() {
    var out = [];
    try {
      if (E.raidInfo && E._i.plv(S) >= 15) {
        var ri = E.raidInfo(S), tn = ri.tiers.filter(function (t) { return t.reached; }).length;
        if (!ri.locked) out.push({ id: 'raid', title: 'RAID', color: '#ff8a5a', lines: [ri.name + ' \u00B7 Lv ' + E.showLv(ri.level), 'Sigils ' + ri.sig + '/' + ri.sigMax + ' \u00B7 ' + Math.round(ri.pct * 100) + '% dealt', 'Rewards ' + tn + '/' + ri.tiers.length + ' \u00B7 ends in ' + Math.max(1, Math.round((ri.endsAt - Date.now()) / 3600000)) + 'h'], bar: [Math.min(100, Math.round(ri.pct * 100)), 100] });
      }
    } catch (e) { }
    try {
      if (E.guildInfo) {
        var gi = E.guildInfo(S);
        if (gi.joined) {
          var out2 = (gi.exps || []).filter(function (x) { return x && x.end; }), back = out2.filter(function (x) { return Date.now() >= x.end; }).length;
          out.push({ id: 'guild', title: 'LANTERN GUILD', color: '#7ab8ff', lines: [gi.rankName + ' \u00B7 ' + gi.merit + ' merit' + (gi.next ? ' / ' + gi.next.merit : ''), (gi.promote && gi.promote.ok ? 'Rank trial ready' : gi.next ? 'Next: ' + gi.next.name : 'Top rank'), out2.length ? out2.length + ' expedition' + (out2.length > 1 ? 's' : '') + ' out' + (back ? ', ' + back + ' back' : '') : 'No expeditions out'], bar: gi.next ? [Math.min(gi.merit, gi.next.merit), gi.next.merit] : null });
        }
      }
    } catch (e) { }
    try {
      if (E.bounties) {
        var bl = E.bounties(S, 0), bd = bl.filter(function (b) { return b.done; }).length, bc = bl.filter(function (b) { return b.done && !b.claimed; }).length;
        if (bl.length) out.push({ id: 'bounties', title: 'BOUNTIES', color: '#ffd36a', lines: bl.map(function (b) { return (b.done ? '\u2713 ' : '\u25CB ') + b.text + (b.done ? '' : ' ' + b.have + '/' + b.need); }).concat(bc ? [bc + ' to claim on your phone'] : []), bar: [bd, bl.length] });
      }
    } catch (e) { }
    try {
      var bw = bindersWatch();
      if (bw) out.push({ id: 'binders', title: 'RIVAL BINDERS', color: '#ffb46a', lines: [bw.crests + ' crest' + (bw.crests === 1 ? '' : 's') + ' \u00B7 +' + bw.bonus + '% XP', 'for you and your Mythos', bw.met.map(function (b) { return b.n.split(' ')[0] + ' ' + b.c + '/4'; }).join(' \u00B7 '), 'Lantern Seals: ' + bw.lseals] });
    } catch (e) { }
    try {
      if (E.currentLand && E.LANDS) { var L = E.LANDS[E.currentLand(S)]; if (L) out.push({ id: 'land', title: 'WORLD', color: '#b0ffcf', lines: [L.name + (S.tw ? ' \u00B7 in ' + (E.TOWNS && E.TOWNS[S.tw.map.split(':')[0]] || { name: 'town' }).name : '')] }); }
    } catch (e) { }
    return out;
  }
  function widgetSteps() {
    var today = E.dayKey(), n = E.stepsToday(S);
    var anyStepQuest = S.quests.some(function (q) { return q.steps; });
    if (!anyStepQuest && !n) return null;
    var goalQ = S.quests.filter(function (q) { return q.steps && E.isScheduledToday(q, today); })[0];
    var next = 0; E.STEP_MILESTONES.some(function (m) { if (n < m) { next = m; return true; } return false; });
    return { day: today, count: n, goal: goalQ ? goalQ.steps : 0, done: goalQ ? E.isDoneToday(goalQ, today) : false,
      next: next, top: E.STEP_MILESTONES[E.STEP_MILESTONES.length - 1], at: (S.stepLog && S.stepLog.day === today && S.stepLog.at) || 0 };
  }
  function pushSettings() {
    var st = S.settings;
    try { if (Native) Native.setReminderSettings(!!st.notifOn, st.hours | 0, st.quietStart | 0, st.quietEnd | 0); } catch (e) { }
    try { if (Native && typeof Native.setResetHour === 'function') Native.setResetHour(st.resetHour | 0); } catch (e) { }
  }

  // ---------- utils ----------
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }
  function buzz(ms) { if (S && S.settings && S.settings.vibe === false) return; try { if (Native) Native.vibrate(ms || 30); } catch (e) { } }
  // v4.3: sound and music (sound.js); settings.sfx / settings.music default on
  // v7.9: painted icons for crystals, forge shards, energy and bond, in place of the old text symbols, wherever they show
  var CUR_IC = { '\u25C6': 'cur_cr', '\u2B22': 'cur_sh', '\u03DF': 'cur_en', '\u26A1': 'cur_en', '\u2665': 'cur_bd' }, CUR_RE = /[\u25C6\u2B22\u03DF\u26A1\u2665]/, CUR_RG = /[\u25C6\u2B22\u03DF\u26A1\u2665]/g;
  function curIco(k, cls) { return '<img class="cur-ic' + (cls ? ' ' + cls : '') + '" src="' + artUrl('ui/' + k + '.webp') + '" alt="">'; }
  function iconize(root) {
    if (!root || !document.createTreeWalker) return;
    if (root.nodeType === 3) root = root.parentNode; if (!root || root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, 4, null, false), list = [], n;
    while ((n = w.nextNode())) if (CUR_RE.test(n.nodeValue)) list.push(n);
    list.forEach(function (t) {
      var p = t.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|text|tspan)$/.test(p.nodeName) || (p.closest && p.closest('svg,[data-noicon]'))) return;
      var frag = document.createDocumentFragment(), str = t.nodeValue, last = 0;
      str.replace(CUR_RG, function (ch, i) {
        if (i > last) frag.appendChild(document.createTextNode(str.slice(last, i)));
        var im = document.createElement('img'); im.className = 'cur-ic'; im.alt = ''; im.src = artUrl('ui/' + CUR_IC[ch] + '.webp'); frag.appendChild(im); last = i + 1; return ch;
      });
      if (last < str.length) frag.appendChild(document.createTextNode(str.slice(last)));
      p.replaceChild(frag, t);
    });
  }
  try {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'characterData') iconize(m.target); else for (var j = 0; j < m.addedNodes.length; j++) { var nd = m.addedNodes[j]; if (nd.nodeType === 1 || nd.nodeType === 3) iconize(nd); } }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  } catch (e) { }
  function sfx(name) { try { if (window.SFX) SFX.play(name); } catch (e) { } }
  document.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest && ev.target.closest('button.toggle'); if (b) sfx('toggle'); }, true);
  function soundSettings() { var m = !!S.settings.mute; try { if (window.SFX) SFX.set({ sfx: !m && S.settings.sfx !== false, music: !m && S.settings.music !== false, musicVol: VOLS[S.settings.musicVol == null ? 1 : S.settings.musicVol] * 0.22 / 0.5, sfxVol: VOLS[S.settings.sfxVol == null ? 1 : S.settings.sfxVol] * 0.55 / 0.5 }); } catch (e) { } }
  var VOLS = [0.25, 0.5, 0.8], VOL_NAMES = ['Low', 'Medium', 'High'];
  function moodMusic() {
    if (!window.SFX) return;
    var m = ui.battle ? battleKind(ui.battle).music + ((ui.battle.enemies || []).some(function (e) { return e.phase === 2 && e.hp > 0; }) && SFX.MOODS && SFX.MOODS[battleKind(ui.battle).music + '2'] ? '2' : '') : (typeof dunEl !== 'undefined' && dunEl && dunEl.parentNode) ? 'dungeon' : 'town';
    SFX.music(m);
  }
  function copyText(text) {
    if (Native) { Native.writeClipboard(text); return true; }
    try { navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }
  function readClip() {
    try { return Native ? Native.readClipboard() : ''; } catch (e) { return ''; }
  }
  function hashStr(t) { var h = 0; for (var i = 0; i < t.length; i++) { h = ((h << 5) - h + t.charCodeAt(i)) | 0; } return String(h); }
  function fmtTime(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  // v5.7: your rank is your Lantern Guild rank (Recruit to Lantern Eternal from v7.6), the same one the guild hall shows.
  function rankName() { return E.playerRank ? E.playerRank(S).name : E.hunterRank(E._i.plv(S)); }
  function rankLevelNote(lv) {
    var r = E.road ? E.road(S) : null;
    if (!r) return '';
    if (!r.joined) return lv === E.showLv(r.joinLvl) ? '<br><br>The Lantern Guild now takes you. Join at the guild hall in Veyl to start your rank.' : '';
    if (r.next && E.showLv(r.next.lv) === lv) return '<br><br>You are now high enough level for the <b>' + esc(r.next.name) + '</b> rank' + (r.needMerit ? ' (still ' + r.needMerit + ' merit to go)' : '. Take the rank trial at the guild hall') + '.';
    return '';
  }
  function rankBadge(level, small) {
    var r = E.playerRank ? E.playerRank(S) : E.hunterRankInfo(level);
    // v8.3: a round guild emblem; before you join, a quiet flame instead of a dash, so it never reads as a button
    if (!r.joined && (r.num === '\u2013' || r.idx < 0)) return '<div class="rank-badge emblem unranked' + (small ? ' small' : '') + '" title="Not in the Lantern Guild yet">' + GI('flame-spin', '#a99cc8', small ? 14 : 20) + '</div>';
    return '<div class="rank-badge emblem' + (small ? ' small' : '') + (r.num.length > 2 ? ' sov' : '') + '" title="' + r.name + '">' + r.num + '</div>';
  }

  // ---------- modal layer ----------
  var modalStack = [];
  function openModal(html, opts) {
    opts = opts || {};
    var o = document.createElement('div');
    o.className = 'overlay' + (opts.top ? ' top' : '') + (opts.cls ? ' ' + opts.cls : '');
    o.innerHTML = '<div class="modal">' + html + '</div>';
    o.addEventListener('click', function (ev) {
      if (ev.target === o && !opts.sticky) closeModal(o);
    });
    $('#layer').appendChild(o);
    modalStack.push({ el: o, onClose: opts.onClose });
    if (!opts.quiet) sfx('open');
    return o;
  }
  function closeModal(el) {
    var i = modalStack.length - 1;
    if (el) i = modalStack.map(function (m) { return m.el; }).indexOf(el);
    if (i < 0) return;
    var m = modalStack.splice(i, 1)[0];
    sfx('close');
    m.el.remove();
    if (m.onClose) m.onClose();
    if (!modalStack.length && ui.pendingCheck) setTimeout(function () { if (!modalStack.length && !sysQueue.length) onFocus(); }, 250);
  }

  var sysQueue = [], sysOpen = false;
  function sysMsg(title, big, body, kind, onDone) {
    sysQueue.push({ title: title, big: big, body: body, kind: kind || '', onDone: onDone });
    if (!sysOpen) nextSys();
  }
  function nextSys() {
    var m = sysQueue.shift();
    if (!m) { sysOpen = false; return; }
    sysOpen = true;
    if (m.kind === 'lvl') { sfx('levelup'); buzz(120); } else if (m.kind === 'evo') { sfx('evolve'); buzz(200); }
    var o = openModal('<div class="panel"><div class="ptitle">' + esc(m.title) + '</div>' +
      (m.big ? '<div class="big">' + esc(m.big) + '</div>' : '') +
      '<div class="body">' + m.body + '</div><div style="margin-top:16px"><button class="btn gold block" data-act="sys-ok">Confirm</button></div></div>',
      { cls: 'sysmsg ' + m.kind, onClose: function () { if (m.onDone) { sysOpen = false; m.onDone(); if (sysQueue.length) setTimeout(nextSys, 60); } else setTimeout(nextSys, 60); } });
    o.querySelector('[data-act=sys-ok]').onclick = function () { closeModal(o); };
    buzz(m.kind === 'lvl' ? 120 : 40);
  }

  function handleEvents(evs) {
    evs.forEach(function (e) {
      if (e.type === 'level') {
        sysMsg('System', 'LEVEL UP!', 'You are now <b>Level ' + e.level + '</b>.<br>+' + (e.level <= 10 ? 3 : 2) + ' stat points to assign. HP and MP restored.' +
          (e.skill ? '<br><br>New skill unlocked: <b>' + esc(e.skill) + '</b>' : '') +
          (e.level >= 120 && e.level % 10 === 0 ? '<br><br><b class="gold">Ascendant Mark ' + Math.min(14, (e.level - 110) / 10) + ' of 14</b>: +1% attack and max HP, for good.' : '') + (e.level === 250 ? '<br><br><b class="gold">LEVEL 250.</b> The top of the climb.' : '') +
          rankLevelNote(e.level) + jobChangeNote(e.level), 'lvl');
      } else if (e.type === 'daily') {
        sysMsg('Nightly Chest', 'ALL CLEAR', 'Every quest tonight is done. Your charge is full until ' + fmtHour(E.dayEnd()) + '.<br>Streak: <b class="gold">' + e.streak + ' night' + (e.streak === 1 ? '' : 's') + '</b><br><br>' +
          e.got.map(esc).join('<br>') +
          (e.milestone ? '<br><br><b class="gold">' + e.milestone.day + '-DAY MILESTONE</b><br>' + e.milestone.got.map(esc).join('<br>') : '') +
          (e.item ? '<br><br><b style="color:' + rarColor(e.item.rarity) + '">' + esc(e.item.name) + '</b> <small class="muted">is in Gear.</small>' : '') +
          '<br><br><small class="muted">Quest XP streak bonus: +' + Math.round(E.streakXpBonus(S) * 100) + '%.</small>', 'lvl');
      } else if (e.type === 'qstreak') {
        sysMsg('Streak', e.stat + ' +1', '<b>' + esc(e.title) + '</b> ' + e.days + ' days in a row.<br>Your ' + ({ STR: 'Strength', AGI: 'Agility', VIT: 'Vitality', INT: 'Intelligence', PER: 'Perception' }[e.stat] || e.stat) + ' grew by 1.');
      } else if (e.type === 'steps') {
        sysMsg('Steps', 'AGILITY +1', '<b>' + e.milestone.toLocaleString() + ' steps</b> tonight.<br>Your Agility grew by 1.');
      } else if (e.type === 'training') {
        toast('Training paid off: ' + e.stat + ' +1');
      } else if (e.type === 'jobchange') {
        if (!e.tier) return;
      } else if (e.type === 'joblevel') {
        var J = E.JOBS[e.cls];
        if (e.perk || e.ability || e.ready) sysMsg('Job', e.name.toUpperCase() + ' JOB LV ' + e.lvl,
          (e.perk && J ? 'New use outside battle:<br><b class="gold">' + esc(J.perkText) + '</b>' : '') +
          (e.ability && J ? 'New job ability: <b class="gold">' + esc(J.ab.name) + '</b><br><small>' + esc(J.ab.desc) + '</small>' : '') +
          (e.ready ? (e.perk || e.ability ? '<br><br>' : '') + '<b class="gold">You can advance down this path</b> once you reach the hero level for it.<br><small class="muted">Status, then Class.</small>' : ''), 'lvl');
        else toast(e.name + ' job Lv ' + e.lvl);
      } else if (e.type === 'shield') {
        sysMsg('Streak Shield', 'STREAK SAVED', 'You missed ' + e.used + ' day' + (e.used > 1 ? 's' : '') + ', so a shield broke to protect your ' + e.streak + '-day streak.<br>Shields left: ' + e.left + '.<br><br>Finish today\'s quests to keep it going.', 'warn');
      } else if (e.type === 'penalty') {
        sysMsg('Warning', 'QUEST FAILED', 'Daily quests were left unfinished.<br>Your ' + e.lost + '-day streak has been lost.<br><br>The System is watching. Begin again today.', 'warn');
      }
    });
  }

  // ---------- header & nav ----------
  function renderHeader() {
    var p = S.player, need = E.xpNeeded(p.level);
    $('#hdr').innerHTML =
      '<div class="hdr-top">' + rankBadge(p.level) +
      '<img class="hdr-face" src="' + heroFaceUrl() + '" alt="">' +
      '<div class="hdr-name" data-act="rename"><div class="n">' + esc(p.name) + ' <span class="pen">\u270E</span></div><div class="l">Lv ' + p.level + ' \u00B7 ' + rankName() + ' \u00B7 ' + (p.title ? '<span class="gold">' + esc(p.title) + '</span>' : esc(E.className(S))) + '</div></div>' +
      '<button class="hdr-mute' + (S.settings.mute ? ' on' : '') + '" data-act="mutetog" aria-label="' + (S.settings.mute ? 'Unmute' : 'Mute') + '">' + (S.settings.mute ? '\uD83D\uDD07' : '\uD83D\uDD0A') + '</button>' +
      '<button class="hdr-sys' + (ui.tab === 'system' ? ' on' : '') + '" data-tab="system" aria-label="Settings">' + Art3.icon('cog', null, 20) + '</button>' +
      '</div>' +
      // v7.7.1: crystals and energy moved down beside the XP bar, so the name and level always have room to show in full
      '<div class="xprow hdr2"><div class="chips">' + (p.streak > 0 ? '<span class="chip st"><b>' + curIco('cur_st') + ' ' + p.streak + 'd</b></span>' : '') + '<span class="chip cr"><b>\u25C6 ' + p.crystals + '</b></span><span class="chip en"><b>\u03DF ' + p.energy + '</b>' + enNextHtml() + '</span></div><span>XP</span><div class="bar"><i style="width:' + Math.min(100, p.xp / need * 100) + '%"></i></div><span>' + p.xp + ' / ' + need + '</span></div>';
  }
  // v4.2: "+1 in 4:12" under the energy chip while energy is below the max
  function enNextHtml() {
    var ms = E.energyNextIn(S); if (!ms) return '';
    var sec = Math.ceil(ms / 1000);
    return '<small class="en-next">+1 in ' + Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2) + '</small>';
  }
  function energyTick() {
    var before = S.player.energy, add = E.regenEnergy(S);
    if (add) { save(); if (ui.battle || modalStack.length) renderHeader(); else { var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; } }
    else { var ch = $('#hdr .chip.en'); if (ch) ch.innerHTML = '<b>\u03DF ' + S.player.energy + '</b>' + enNextHtml(); }
  }
  setInterval(energyTick, 1000);
  var TABS = [['quests', 'Quests', 'scroll-unfurled'], ['hunt', 'Hunt', 'crossed-swords'], ['spirits', 'Mythos', 'spark-spirit'], ['hero', 'Hero', 'swordman'], ['journey', 'Journey', 'treasure-map']];
  var TAB_ALIAS = { status: 'hero', gear: 'hero', gates: 'hunt', altar: 'spirits', missions: 'hunt' };
  function renderNav() {
    if (TAB_ALIAS[ui.tab]) ui.tab = TAB_ALIAS[ui.tab];
    $('#nav').innerHTML = TABS.map(function (t) {
      var on = ui.tab === t[0];
      var dot = ((t[0] === 'hero' && (S.player.points > 0 || E.classChoice(S))) || (t[0] === 'journey' && (E.unreadCount(S) + E.claimable(S) + (E.bountiesReady ? E.bountiesReady(S) : 0)) > 0) ||
        (t[0] === 'hunt' && ((S.world && S.world.breaks && Object.keys(S.world.breaks).length) || E.havenReady(S) > 0 || visitorWaiting()))) ? '<span class="dot"></span>' : '';
      return '<button data-tab="' + t[0] + '" class="' + (on ? 'on' : '') + '">' + Art3.icon(t[2], null, 22) + '<span>' + t[1] + '</span>' + dot + '</button>';
    }).join('');
    Array.prototype.forEach.call($('#nav').querySelectorAll('button'), function (b) {
      b.onclick = function () { if (ui.tab !== b.getAttribute('data-tab')) sfx('tab'); ui.tab = b.getAttribute('data-tab'); render(); $('#main').scrollTop = 0; };
    });
  }

  function render() {
    if (TAB_ALIAS[ui.tab]) ui.tab = TAB_ALIAS[ui.tab];
    renderHeader(); renderNav();
    var sb = $('#hdr').querySelector('.hdr-sys'); if (sb) sb.onclick = function () { ui.tab = 'system'; render(); $('#main').scrollTop = 0; };
    var hm = $('#hdr').querySelector('.hdr-mute'); if (hm) hm.onclick = function () { ACTIONS.mutetog(); };
    var hn = $('#hdr').querySelector('.hdr-name'); if (hn) hn.onclick = function () { ACTIONS.rename(); };
    var hf = $('#hdr').querySelector('.hdr-face'); if (hf) hf.onclick = function () { portraitModal(false); };
    var v = VIEWS[ui.tab] || VIEWS.quests;
    $('#main').innerHTML = v();
    bind($('#main'));
    if (S.needStarter && !ui.starterOpen) setTimeout(showStarter, 60);
    else if (S.openingDone === 'caught' && !ui.battle && !ui.starterOpen && !modalStack.length) { ui.starterOpen = true; setTimeout(function () { openingAfter({ opening: true }); }, 60); }
    bountyNotice();
    tutAfterRender();
    moodMusic();
    codexFindBind();
    if (S.nm76new && !IS_BG) { delete S.nm76new; setTimeout(function () { toast('Every Mythos now has a name of its own. Nicknames you gave stay as you typed them.'); }, 1500); }
  }
  function codexFindBind() {
    var q = document.getElementById('codexq'); if (!q) return;
    var run = function () {
      var v = (q.value || '').trim().toLowerCase(); ui.codexQ = q.value;
      Array.prototype.forEach.call(document.querySelectorAll('.spgrid.codex .spcard[data-nm]'), function (c) { c.style.display = !v || c.getAttribute('data-nm').indexOf(v) >= 0 ? '' : 'none'; });
    };
    q.oninput = run; run();
  }

  // ---------- generic action binding ----------
  var ACTIONS = {};
  function bind(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (el) {
      var a = el.getAttribute('data-act');
      if (!ACTIONS[a]) return;
      el.onclick = function (ev) { ev.stopPropagation(); ACTIONS[a](el.getAttribute('data-arg'), el); };
    });
  }

  // ---------- v4.0: tutorials ----------
  // Each part of the game has a short guide that plays once, the first time you open it. Any guide can be
  // skipped, all of them can be turned off in System, and "Replay all tutorials" there plays them again.
  // A step can point at something on screen (sel), and some steps wait for you to tap it (tap).
  var TUT = {
    welcome: [
      { text: 'Welcome to Ascend, {name}. Here\u2019s a quick look around. Every part of the game shows its own short guide the first time you open it.' },
      { name: true, text: 'First, what should the System call you?' },
      { sel: '#main .quest', text: 'These are today\u2019s quests: real things you want to get done. Tap the circle when you finish one to earn XP, crystals and stats.' },
      { sel: '#main .quest .edit-btn', text: 'Tap \u22EE to change or remove a quest. Add new ones with the + button.' },
      { sel: '#hdr .hdr-name', text: 'Your level and rank. Tap your name any time to change it.' },
      { sel: '#hdr .chips', text: 'Crystals buy and train things. Energy (\u03DF) pays for fights, and you earn it by finishing quests.' },
      { sel: '#nav [data-tab=hunt]', tap: true, text: 'Hunt is where you explore and fight. Tap it.' }
    ],
    map: [
      { sel: '.maphead', text: 'This is the world map. The top shows the region you\u2019re in, its level range and its elements.' },
      { sel: '.mdpad', text: 'Walk with the arrows, or tap a spot on the map to walk there.' },
      { sel: '#mapview', text: 'Wild ground can start a fight, which costs 2 energy. Fog hides places you haven\u2019t been. Look for treasure chests (they move and refill every day), lore stones, shrines and Mythos nests.' },
      { sel: '.fieldab', text: 'At Lv 10, a Mythos teaches an ability for its element: 7 elements, 7 abilities, like walking on ice, sensing treasure or flying back to places you\u2019ve been.' },
      { sel: '#mapview .m3d.gate', text: 'Glowing arches are Gates: dungeons with a boss at the end. Walk onto one to enter it.' }
    ],
    gates: [
      { sel: '#main .mapact [data-act=enter]', text: 'You\u2019re standing at a Gate. You pay the energy once, then explore it to find the boss. Clear it once and it closes, but it can come back later as a Rift somewhere else in the region.' }
    ],
    dungeon: [
      { sel: '.dungeon .d-top', text: 'You\u2019re inside a Gate. Each run is a new map. The bar shows how much of it you have explored.' },
      { sel: '.dungeon .dtview', text: 'Walk with the arrows or tap where you want to go. The boss is hidden in one of the far chambers. Wild Mythos jump out of the dark, most often on rough ground, and things glint on the floor.' },
      { sel: '.dungeon .dstat', text: 'Your HP and MP carry through the whole run. Drink a potion here between fights, or rest at a camp if you find one.' },
      { sel: '.dungeon [data-x=dleave]', text: 'Leave ends the run early. You keep everything you found. Some Gates are Crimson Sealed and won\u2019t let you leave until the boss falls.' }
    ],
    battle: [
      { sel: '.battle .stage', text: 'You and your Mythos are on the left, enemies on the right. The tag over an enemy shows what it will do next.' },
      { sel: '.battle [data-b=skills]', text: 'Skills cost MP. They hit harder or help you.' },
      { sel: '.battle [data-b=summons]', text: 'Your first two party Mythos start on the field. Summon brings in a benched party Mythos for MP once one falls. Only two can fight at once.' },
      { sel: '.battle [data-b=orders]', text: 'Mythos lets you order a Mythos to use one of its abilities. It doesn\u2019t use your turn.' },
      { sel: '.battle [data-b=guard]', text: 'Guard blocks most damage this turn. Items has your potions and tonics.' },
      { sel: '.battle .autop', text: 'Auto battle is on. These switches decide whether it uses skills, potions and Mythos.' },
      { sel: '.battle [data-b=auto]', text: 'AUTO fights for you and picks smart moves. The button next to it sets the speed.' },
      { sel: '.battle .bar.brk', text: 'The thin gold bar under an enemy is its Break bar. Hits on its weakness fill it fast. When it fills, the enemy loses its next turn and takes 50% more damage.' },
      { sel: '.battle .finbtn', text: 'Team finisher: when your Surge is full and a Mythos you have bonded with to bond 5 or more is on the field, you can strike together. Each element has its own finisher.' },
      { sel: '.battle [data-b=attack]', tap: true, text: 'Your turn. Tap Attack.' }
    ],
    openBattle: [
      { text: 'Grandmaster Aldric: "First fights are about reading the field. Let me walk you through it."' },
      { sel: '.battle .stage', text: 'You are on the left, the Mythos is on the right. The tag over it shows what it plans to do next, so you can get ready.' },
      { sel: '.battle .b-player', text: 'Your HP and MP. Attacks spend nothing, skills cost MP, and the Surge bar fills as you fight. When it is full, unleash an Ascendant Surge.' },
      { sel: '.battle [data-b=skills]', text: 'Skills hit harder or help you. You learn new ones as you level.' },
      { sel: '.battle [data-b=guard]', text: 'Guard blocks most damage for a turn. Items has your potions and tonics for HP, MP and bad statuses.' },
      { text: 'Elements matter. Water beats Fire, Fire beats Frost, Frost beats Earth, Earth beats Storm, Storm beats Water, and Light and Shadow hurt each other. Hit weaknesses for extra damage.' },
      { sel: '.battle [data-b=summons]', text: 'Your first two party Mythos start every fight. When one falls, Summon brings in another from your party for MP. Only party Mythos can fight, two at a time.' },
      { text: 'This young Mythos will not let itself fall. Wear it down, and when its HP is low, throw a Binding Seal.' },
      { sel: '.battle [data-b=attack]', tap: true, text: 'Your turn. Tap Attack.' }
    ],
    openSeal: [
      { sel: '.battle .sealbtn', tap: true, text: 'It is worn out. Throw a Binding Seal now! In this first fight the seal cannot miss.' }
    ],
    openWild: [
      { text: 'Grandmaster Aldric: "There are three hundred kinds of Mythos out there. Here is how you find them."' },
      { text: 'Wild Mythos live out on the world map. Walk through grass, forest, shore and mountain and they will jump out at you. Each wild fight costs a little energy.' },
      { text: 'Every Mythos keeps to land that suits it: Water near coasts and rivers, Earth, Frost and Storm in the mountains, Shadow and Earth in deep forest, Light along the roads. New lands open as you clear every Gate before them.' },
      { text: 'Out in the wild the seal can miss. Weaken a Mythos first: the lower its HP, the better your odds, and every miss makes the next throw a little easier.' },
      { text: 'Binding Seals come from the shop in town, from chests and from scattered packs. Only you throw seals. In auto battle, the fight pauses when a Mythos is worn down, so you can choose to throw one.' },
      { text: 'Every Mythos you meet goes into the Codex, under Mythos > Codex. Forms you have not found stay dark until you do. On a Mythos\u2019s page, \u201CWhere to find it\u201D shows where it lives on the map.' },
      { sel: '.partybtn', text: 'Your party fights beside you in every battle. Tap Party any time to see their stats and moves.' },
      { sel: '.qlogbtn', text: 'Jobs from townsfolk and the Guild go in your Quest log. Now go and see Veyl Harbor. The door is behind you.' }
    ],
    catch: [
      { sel: '.battle .sealbtn', text: 'This is a wild Mythos. Weaken it, then throw a Binding Seal to catch it. The lower its HP, the better your odds.' },
      { text: 'Auto battle never throws a seal: it pauses when a Mythos is worn down and waits for you. You can turn the pause off in the auto battle panel. Fighting Mythos also drops essence that raises their tier.' }
    ],
    spirits: [
      { sel: '#main .party', text: 'Your party. The first two start every battle; the rest wait on the bench and can be summoned when one falls. Only party Mythos can fight, two at a time.' },
      { sel: '#main .spgrid .spcard', tap: true, text: 'Tap a Mythos to see its lore and abilities, and to give it a nickname.' }
    ],
    spirit: [
      { sel: '.overlay .nickbtn', text: 'Tap the pencil to give this Mythos a nickname.' },
      { sel: '.overlay .abil', text: 'Mythos learn abilities at Lv ' + E.SPIRIT_LEARN.join(', ').replace(/, (\d+)$/, ' and $1') + ', and use them on their own in battle.' },
      { sel: '.overlay .tierbox', text: 'Essence from wild fights raises a Mythos\u2019 tier, for more HP and damage.' },
      { sel: '.overlay [data-x=bond]', text: 'Bond lets you read your Mythos\u2019s mood and pick how to respond, 3 times a day. A bonded Mythos gives you a bonus in battle.' },
      { sel: '.overlay [data-x=train]', text: 'Train spends crystals to level a Mythos up without fighting.' }
    ],
    raid: [
      { sel: '#main .panel.raid', text: 'A zodiac raid boss. A new one comes down every 3 days, through all twelve. Each fight costs a Raid Sigil and lasts 12 turns.' },
      { sel: '#main .raid-bar', text: 'Every point of damage you deal adds up over the 3 days and unlocks these rewards, even when you don’t win. Beat it in time for a chance to catch it.' }
    ],
    guild: [
      { sel: '#main .guild-join, #main .guild-top', text: 'The Lantern Guild. Almost everything you do earns merit. With enough merit and level, an officer tests you in a timed rank trial. Eleven ranks, from Recruit up to Lantern Eternal.' },
      { sel: '#main .g-ladder', text: 'Each rank opens more recruit slots and expeditions, and a bigger daily stipend.' }
    ],
    shop: [
      { sel: '#main .shop-row [data-act=shopbuy]', text: 'The item shop. Spend crystals on potions, energy, seals, shields and more.' },
      { sel: '#main .panel', text: 'Things like energy potions and incense go to your bag. Use them from here whenever you like.' }
    ],
    legends: [{ sel: '#main .note', text: 'Legend Hunts: every legendary Mythos is tracked down in five steps. Rumors arrive as you level up.' }],
    jobs: [{ sel: '#main .card', text: 'Jobs are short daily contracts. They pay Forge Shards, which upgrade your gear.' }],
    hero: [
      { sel: '#main .stat-row', text: 'Your stats. You get points as you level. Tap + to spend them.' },
      { sel: '#main [data-act=heroview][data-arg=class]', text: 'Class: pick a path at Lv ' + E.showLv(E.CLASS_TIER_LEVEL[1]) + ', then advance at Lv ' + E.showLv(E.CLASS_TIER_LEVEL[2]) + ', ' + E.showLv(E.CLASS_TIER_LEVEL[3]) + ', ' + E.showLv(E.CLASS_TIER_LEVEL[4]) + ', ' + E.showLv(E.CLASS_TIER_LEVEL[5]) + ' and ' + E.showLv(E.CLASS_TIER_LEVEL[6]) + '.' },
      { sel: '#main [data-act=heroview][data-arg=gear]', text: 'Gear: equip weapons and armor from Gates and shops, and upgrade them with Forge Shards.' }
    ],
    journey: [{ sel: '#main .jhero', text: 'Your Journey: rank, level and streak at the top.' }, { sel: '#main .bounties', text: 'Daily and weekly bounties pay out for things you do in the game. Claim them all to open the bonus chest.' }, { sel: '#main .seg3', text: 'Milestones, the Story and your habit Stats are on the other pages.' }]
  };
  var tutState = null, tutEl = null;
  function tutData() { if (!S.tut || typeof S.tut !== 'object') S.tut = { seen: {} }; if (!S.tut.seen) S.tut.seen = {}; return S.tut; }
  function tutSeen(k) { var t = tutData(); return !!(t.off || t.seen[k]); }
  // Starts the first unseen guide in keys, after a short wait so the screen has settled.
  function tutMaybe(keys, delay, allowModal) {
    if (!keys || !keys.length) return;
    setTimeout(function () {
      if (tutState || S.needStarter || ui.starterOpen) return;
      if (!allowModal && modalStack.length) return;
      for (var i = 0; i < keys.length; i++) if (TUT[keys[i]] && !tutSeen(keys[i])) { tutStart(keys[i]); return; }
    }, delay || 400);
  }
  function tutAfterRender() {
    if (ui.battle || (dunEl && dunEl.parentNode)) return;
    var k = { quests: 'welcome', spirits: 'spirits', hero: 'hero', journey: 'journey' }[ui.tab];
    if (ui.tab === 'hunt') k = { map: 'map', shop: 'shop', legends: 'legends', contracts: 'jobs', raid: 'raid', guild: 'guild' }[ui.hview || 'map'];
    if (k === 'map' && tutSeen('map') && document.querySelector('#main .mapact [data-act=enter]')) k = 'gates';
    if (k) tutMaybe([k], 500);
  }
  function tutStart(k) {
    tutState = { k: k, i: 0 };
    clearTimeout(autoTimer);
    tutShow();
  }
  function tutTarget(st) {
    if (!st.sel) return null;
    var els = document.querySelectorAll(st.sel);
    for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.width > 0 || r.height > 0 || !window.innerHeight) return els[i]; }
    return els[0] || null;
  }
  function tutShow() {
    var ts = tutState; if (!ts) return;
    var steps = TUT[ts.k];
    // skip steps whose target isn't on this screen
    while (ts.i < steps.length && steps[ts.i].sel && !tutTarget(steps[ts.i])) ts.i++;
    if (ts.i >= steps.length) return tutEnd(false);
    var st = steps[ts.i], el = tutTarget(st);
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { el.scrollIntoView(); } }
    if (!tutEl) { tutEl = document.createElement('div'); tutEl.className = 'tut'; document.body.appendChild(tutEl); }
    var last = !steps.slice(ts.i + 1).some(function (x) { return !x.sel || tutTarget(x); });
    var txt = esc(st.text.replace('{name}', S.player.name || 'Hunter'));
    var body = '<div class="tut-txt">' + txt + '</div>' +
      (st.name ? '<input class="tut-in" maxlength="24" value="' + esc(S.player.name || '') + '">' : '') +
      '<div class="tut-btns">' + (st.tap ? '<span class="tut-hint">Tap the glowing spot</span>' : '<button class="btn small" data-t="next">' + (st.name ? 'Save' : last ? 'Got it' : 'Next') + '</button>') +
      '<button class="btn ghost small" data-t="skip">Skip</button></div>' +
      '<div class="tut-foot"><span>' + (ts.i + 1) + ' / ' + steps.length + '</span><a data-t="off">Turn off tutorials</a></div>';
    tutEl.innerHTML = '<div class="tut-catch"></div><div class="tut-hole' + (el ? '' : ' none') + (st.tap ? ' tap' : '') + '"></div><div class="tut-tip">' + body + '</div>';
    var hole = tutEl.querySelector('.tut-hole'), tip = tutEl.querySelector('.tut-tip'), catcher = tutEl.querySelector('.tut-catch');
    var place = function () {
      var vh = window.innerHeight || 700, vw = window.innerWidth || 400;
      if (el) {
        var r = el.getBoundingClientRect(), p = 6;
        hole.style.left = (r.left - p) + 'px'; hole.style.top = (r.top - p) + 'px'; hole.style.width = (r.width + p * 2) + 'px'; hole.style.height = (r.height + p * 2) + 'px';
        var th = tip.offsetHeight || 150;
        var below = r.bottom + 14 + th < vh - 8;
        tip.style.top = Math.max(8, Math.min(vh - th - 8, below ? r.bottom + 14 : r.top - 14 - th)) + 'px';
      } else tip.style.top = Math.max(8, (vh - (tip.offsetHeight || 150)) / 2) + 'px';
      tip.style.left = Math.max(8, (vw - Math.min(vw - 16, 360)) / 2) + 'px';
    };
    place(); setTimeout(place, 60); setTimeout(place, 300);
    catcher.onclick = function (ev) {
      if (!st.tap || !el) { tip.classList.remove('nudge'); void tip.offsetWidth; tip.classList.add('nudge'); return; }
      var r = el.getBoundingClientRect(), x = ev.clientX, y = ev.clientY;
      if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) tutTap();
      else { tip.classList.remove('nudge'); void tip.offsetWidth; tip.classList.add('nudge'); }
    };
    Array.prototype.forEach.call(tutEl.querySelectorAll('[data-t]'), function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        var t = b.getAttribute('data-t');
        if (t === 'next') {
          if (st.name) { var v = (tutEl.querySelector('.tut-in').value || '').replace(/[<>\u0000-\u001f]/g, '').trim(); if (v) { S.player.name = v.slice(0, 24); save(); renderHeader(); } }
          tutNext();
        } else if (t === 'skip') tutEnd(false);
        else if (t === 'off') { tutData().off = true; save(); tutEnd(false); toast('Tutorials are off. Turn them back on in System.'); }
      };
    });
  }
  function tutNext() { if (!tutState) return; tutState.i++; tutShow(); }
  // A tap step: do what the highlighted button does, then go on once the screen has changed.
  function tutTap() {
    var ts = tutState; if (!ts) return;
    var st = TUT[ts.k][ts.i], el = tutTarget(st);
    if (tutEl) tutEl.style.display = 'none';
    var lastStep = !TUT[ts.k].slice(ts.i + 1).length;
    if (lastStep) tutEnd(true);
    if (el) el.click();
    if (!lastStep) setTimeout(function () { if (tutState === ts) { if (tutEl) tutEl.style.display = ''; tutNext(); } }, 600);
  }
  function tutEnd(quiet) {
    var ts = tutState; tutState = null;
    if (ts) { tutData().seen[ts.k] = 1; save(); }
    if (tutEl) { tutEl.parentNode && tutEl.parentNode.removeChild(tutEl); tutEl = null; }
    // a guide for the screen you're now on may be waiting
    setTimeout(function () {
      if (ui.battle) { scheduleAuto(); tutMaybe(ui.battle.wild ? ['catch', 'battle'] : ['battle'], 300); }
      else if (dunEl && dunEl.parentNode) tutMaybe(['dungeon'], 300);
      else if (modalStack.length) { var sp = document.querySelector('.overlay .abil'); if (sp) tutMaybe(['spirit'], 300, true); }
      else tutAfterRender();
    }, quiet ? 900 : 200);
  }
  // v5.1: one switch that silences music and sound effects (vibration has its own switch)
  ACTIONS.mutetog = function () { S.settings.mute = !S.settings.mute; save(); soundSettings(); if (!S.settings.mute) moodMusic(); render(); toast(S.settings.mute ? 'Sound muted' : 'Sound on'); };
  ACTIONS.sndtog = function (k) {
    S.settings[k] = S.settings[k] === false; save(); soundSettings(); moodMusic(); render();
    if (k === 'sfx' && S.settings.sfx) sfx('coin'); if (k === 'vibe' && S.settings.vibe) buzz(60);
  };
  ACTIONS.voltog = function (k) { S.settings[k] = ((S.settings[k] == null ? 1 : S.settings[k]) + 1) % 3; save(); soundSettings(); render(); sfx('coin'); };
  ACTIONS.tuttog = function () { var t = tutData(); t.off = !t.off; save(); render(); toast(t.off ? 'Tutorials are off' : 'Tutorials are on'); };
  ACTIONS.tutreset = function () {
    confirmBox('Play every tutorial again, the next time you open each part of the game?', 'Replay', function () { var t = tutData(); t.seen = {}; t.off = false; save(); render(); toast('Tutorials will play again'); });
  };
  window.__tut = { start: tutStart, next: tutNext, tap: tutTap, end: tutEnd, state: function () { return tutState; }, data: tutData, TUT: TUT };

  // ---------- QUESTS ----------
  function questMeta(q) {
    var parts = [];
    var r = E.questPayout ? E.questPayout(S, q.rank) : E.QUEST_REWARD[q.rank];
    parts.push('<span class="tag rkt-' + q.rank + '">' + E.tierName(q.rank) + '</span>');
    if (q.type === 'weekly') parts.push('<span class="tag">' + q.days.map(function (d) { return E.DAYS[d]; }).join(' ') + '</span>');
    else parts.push('<span class="tag">' + (q.type === 'once' ? 'one-time' : 'daily') + '</span>');
    if (q.stat) parts.push('<span class="tag">' + q.stat + '</span>');
    if (q.remind) parts.push('<span class="tag bell">\u23F0 ' + E.remindLabel(q.remind) + '</span>');
    if (q.timer) parts.push('<span class="tag timer">\u23F1 ' + q.timer + ' min</span>');
    if (q.steps) parts.push('<span class="tag timer">\uD83D\uDC63 ' + q.steps.toLocaleString() + '</span>');
    if (q.type !== 'once') {
      var qsn = E.questStreak(q);
      if (q.streakStat) parts.push('<span class="tag qstreak">\uD83D\uDD25 ' + qsn + (qsn === 1 ? ' day' : ' days') + ' \u00B7 ' + q.streakStat + ' +1 at ' + E.nextStreakMilestone(qsn) + '</span>');
      else if (qsn >= 2) parts.push('<span class="tag qstreak">\uD83D\uDD25 ' + qsn + '</span>');
    }
    if (q.source === 'claude') parts.push('<span class="tag claude">from Claude</span>');
    parts.push('+' + r.xp + ' XP \u00B7 \u25C6' + r.cr);
    return parts.join('');
  }
  // v7.6: an optional one-line note on a finished quest (no photos). Steps and finished timers count by themselves.
  // Notes live only in this phone's local storage, never in the save, the report or a backup, and are cleared after 14 days.
  var NOTE_KEY = 'ascendQuestNotes1';
  function questNotes() {
    var o = {}; try { o = JSON.parse(localStorage.getItem(NOTE_KEY) || '{}') || {}; } catch (e) { o = {}; }
    var cut = E.addDays(E.dayKey(), -14), ch = false;
    Object.keys(o).forEach(function (k) { if ((o[k].day || '') < cut) { delete o[k]; ch = true; } });
    if (ch) try { localStorage.setItem(NOTE_KEY, JSON.stringify(o)); } catch (e) { }
    return o;
  }
  function proofTag(q, today, interactive) {
    if (!interactive || S.settings.proofs === false) return '';
    if (q.proofDay === today) return '<span class="tag proof">\u2713 ' + ({ steps: 'steps counted', timer: 'timer finished' }[q.proofKind] || 'noted') + '</span>';
    if (q.steps || q.timer || !E.isDoneToday(q, today)) return '';
    return '<button class="tag proofbtn" data-act="qnote" data-arg="' + esc(q.id) + '">\u270E add a note</button>';
  }
  ACTIONS.qnote = function (id) {
    var q = S.quests.filter(function (x) { return x.id === id; })[0]; if (!q) return;
    var today = E.dayKey(), notes = questNotes(), cur = notes[today + ':' + id];
    var o = openModal('<div class="panel"><div class="ptitle">Quest Note<small>' + esc(q.title) + '</small></div>' +
      '<div class="field"><input id="qnote" maxlength="140" placeholder="One line about how it went" value="' + esc(cur ? cur.note : '') + '"></div>' +
      '<div class="muted small">Optional. It adds a little to Tonight\u2019s Charge and stays on this phone.</div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn gold" data-x="save">Save note</button><button class="btn ghost" data-act="mclose">Cancel</button></div></div>', { top: true });
    bind(o);
    var inp = o.querySelector('#qnote'); setTimeout(function () { try { inp.focus(); } catch (e) { } }, 80);
    o.querySelector('[data-x=save]').onclick = function () {
      var v = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      if (!v) { toast('Write a few words first, or tap Cancel.'); return; }
      var n = questNotes(); n[today + ':' + id] = { day: today, note: v }; try { localStorage.setItem(NOTE_KEY, JSON.stringify(n)); } catch (e) { }
      q.proofDay = today; q.proofKind = 'note'; save(); closeModal(o); render();
      var c = E.questCharge(S, today); toast('Noted. Tonight\u2019s Charge is +' + c.rewardPct + '%.');
    };
  }
  function questRow(q, today, interactive) {
    var done = E.isDoneToday(q, today);
    return '<div class="quest' + (done ? ' done' : '') + '">' +
      (interactive ? '<button class="check" data-act="toggle" data-arg="' + esc(q.id) + '">' + (done ? '\u2713' : '') + '</button>' : '') +
      '<div class="rk rk-' + q.rank + '" title="' + E.tierName(q.rank) + '">' + E.tierNum(q.rank) + '</div>' +
      '<div class="qbody"><div class="qt">' + esc(q.title) + '</div>' +
      (q.note ? '<div class="qnote">' + esc(q.note) + '</div>' : '') +
      '<div class="qmeta">' + questMeta(q) + proofTag(q, today, interactive) + '</div>' + (interactive && !done ? timerHtml(q) : '') + '</div>' +
      '<button class="edit-btn" data-act="edit" data-arg="' + esc(q.id) + '">\u22EE</button></div>';
  }
  function fmtLeft(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function stepHtml(q) {
    var n = E.stepsToday(S), pct = Math.min(100, n / q.steps * 100);
    return '<div class="qtimer"><span class="qt-steps">\uD83D\uDC63 ' + n.toLocaleString() + '</span><div class="bar"><i style="width:' + pct + '%"></i></div><span class="muted small">' + q.steps.toLocaleString() + '</span></div>';
  }
  function timerHtml(q) {
    if (q.steps) return stepHtml(q);
    if (!q.timer) return '';
    if (q.timerEnd) {
      var left = q.timerEnd - Date.now(), pct = Math.min(100, Math.max(0, 100 - left / (q.timer * 600)));
      return '<div class="qtimer run"><span class="qt-clock" data-end="' + q.timerEnd + '" data-len="' + q.timer + '">' + fmtLeft(left) + '</span>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div><button class="btn small ghost" data-act="tstop" data-arg="' + esc(q.id) + '">Stop</button></div>';
    }
    return '<div class="qtimer"><button class="btn small" data-act="tstart" data-arg="' + esc(q.id) + '">\u25B6 Start ' + q.timer + ' min timer</button></div>';
  }
  ACTIONS.tstart = function (id) {
    if (E.startTimer(S, id)) { save(); render(); buzz(20); toast('Timer started. Ascend will tell you when it\'s done.'); }
  };
  ACTIONS.tstop = function (id) {
    var q = S.quests.filter(function (x) { return x.id === id; })[0]; if (!q) return;
    confirmBox('Stop the timer for "' + q.title + '"? It won\'t count as done.', 'Stop', function () { E.stopTimer(S, id); save(); render(); });
  };
  function tickTimers() {
    var evs = E.checkTimers(S);
    if (evs.length) {
      save(); if (!ui.battle) render(); buzz(60);
      var qe = evs.filter(function (e) { return e.type === 'quest'; })[0];
      if (qe) toast('\u23F1 Timer done: ' + qe.title + '  \u00B7  +' + qe.xp + ' XP');
      handleEvents(evs); if (!ui.battle) checkProgress();
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll('.qt-clock'), function (el) {
      var end = +el.getAttribute('data-end'), len = +el.getAttribute('data-len');
      el.textContent = fmtLeft(end - Date.now());
      var bar = el.parentNode.querySelector('.bar i'); if (bar) bar.style.width = Math.min(100, Math.max(0, 100 - (end - Date.now()) / (len * 600))) + '%';
    });
  }
  setInterval(tickTimers, 1000);

  var VIEWS = {};
  function weeklyCard(compact) {
    if (!E.weeklyBoss) return '';
    var wb = E.weeklyBoss(S), names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    if (compact && !wb.available) return '';
    var pips = wb.days.map(function (d, i) { return '<span class="wpip' + (d.ok ? ' ok' : '') + (d.today ? ' now' : '') + (d.future ? ' fut' : '') + '">' + (d.ok ? '\u2713' : names[i]) + '</span>'; }).join('');
    return '<div class="card weekly' + (wb.available ? ' ready' : '') + '"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">WEEKLY BOSS' + (wb.available ? ' \u00B7 READY' : '') + '</div>' +
      '<div class="ct">' + esc(wb.available ? wb.name : wb.beatThisWeek ? 'Beaten this week' : 'Clear your dailies every day') + '</div>' +
      '<div class="small muted">' + (wb.available ? esc(wb.line) + ' Fight it before the week after ends.' : 'Finish all your daily quests every day this week, Monday to Sunday, to call it out. ' + wb.cleared + '/7 so far.') + '</div>' +
      '<div class="wpips">' + pips + '</div></div>' + (wb.available ? '<button class="btn gold" data-act="weekly">Fight</button>' : '') + '</div></div>';
  }
  ACTIONS.weekly = function () {
    confirmBox('Fight the weekly boss? It hits hard and has a lot of HP. You can fight it once for this week.', 'Fight', function () { startBattleUi(E.startWeeklyBoss(S)); });
  };
  // v7.6: the first screen is built around tonight's real quests: what they charge, and the chest they open
  function chargeBar(c) {
    var segs = ''; for (var k = 0; k < c.max; k++) segs += '<i class="' + (k < c.n ? 'on' : '') + '"></i>';
    return '<div class="chg-bar">' + segs + '</div>';
  }
  function tonightPanel(recurring, today) {
    var c = E.questCharge(S, today), nc = E.nightlyChest(S), claimed = S.bonusDay === today, p = S.player;
    var pct = c.total ? c.done / c.total : 1, R = 26, C = 2 * Math.PI * R;
    var ring = '<svg class="tn-ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="' + R + '" class="bg"/>' + (pct > 0 ? '<circle cx="32" cy="32" r="' + R + '" class="fg" stroke-dasharray="' + (C * pct).toFixed(1) + ' ' + C.toFixed(1) + '"/>' : '') + '</svg>' +
      '<div class="tn-num">' + (c.total ? c.done + '<small>/' + c.total + '</small>' : '\u263E') + '</div>';
    var head = c.rest ? 'Rest night' : claimed ? 'All done tonight' : c.total - c.done === 1 ? 'One quest left' : (c.total - c.done) + ' quests left';
    var sub = c.rest ? 'Nothing is scheduled tonight, so you start half charged.' : claimed ? 'The Nightly Chest is open. Your full charge lasts until ' + fmtHour(E.dayEnd()) + '.' : 'Each one charges the whole game until ' + fmtHour(E.dayEnd()) + '.';
    var h = '<div class="panel tonight' + (claimed ? ' cleared' : '') + '"><div class="tn-top"><div class="tn-ringw">' + ring + '</div><div class="tn-txt"><div class="eyebrow">\u2726 ' + p.streak + ' day streak</div><div class="ct">' + head + '</div><div class="small muted">' + sub + '</div></div></div>';
    if (ui.qGain && Date.now() - ui.qGain.at < 5000) h += '<div class="tn-gain">' + esc(ui.qGain.t) + '</div>';
    h += '<div class="tn-charge"><div class="row"><b>Charge</b><span class="spacer"></span><span class="gold">+' + c.rewardPct + '%</span></div>' + chargeBar(c) +
      '<div class="small muted">' + (c.n ? '+' + c.rewardPct + '% crystals and XP from every fight \u00B7 +' + c.catchPct + '% catch chance' : 'Finish a quest to start charging: crystals, XP and catch chance from every fight.') +
      (c.n < c.max && !c.rest ? ' \u00B7 next quest: <b>+' + c.nextRewardPct + '%</b>' : '') + '</div></div>';
    if (!c.rest) {
      var bits = ['\u25C6 ' + nc.cr, '+' + nc.xp + ' XP', '<span class="shard">\u2B22 ' + nc.shards + '</span>', nc.seals + ' seal' + (nc.seals > 1 ? 's' : ''), '\u03DF ' + nc.en];
      if (nc.extra) bits.push(esc(nc.extra));
      h += '<div class="tn-chest' + (claimed ? ' open' : '') + '">' + GI('open-treasure-chest', claimed ? '#5fd38a' : '#ffd36a', 30) + '<div style="flex:1;min-width:0"><div><b>Nightly Chest</b> <span class="muted small">' + (claimed ? 'opened' : 'clear every quest to open') + '</span></div>' +
        '<div class="small">' + (claimed ? 'Tomorrow\u2019s chest grows with your streak.' : bits.join(' \u00B7 ')) + (nc.streakPct && !claimed ? ' <span class="muted">(streak +' + nc.streakPct + '%)</span>' : '') + '</div></div></div>';
    }
    return h + '</div>';
  }
  VIEWS.quests = function () {
    var today = E.dayKey();
    var list = E.todaysQuests(S, today);
    var recurring = list.filter(function (q) { return q.type !== 'once'; });
    var once = list.filter(function (q) { return q.type === 'once'; });
    var others = S.quests.filter(function (q) { return list.indexOf(q) < 0; });
    // v7.6 QoL: quests still to do sit on top, finished ones drop below them (order kept otherwise)
    var byDone = function (L) { return L.map(function (q, i) { return [E.isDoneToday(q, today) ? 1 : 0, i, q]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); };
    recurring = byDone(recurring); once = byDone(once);
    var tk = today.split('-');
    var h = '<div class="view-title row">Tonight<span class="spacer"></span><button class="btn small qadd" data-act="new">+ Add quest</button></div>';
    h += tonightPanel(recurring, today);
    h += '<div class="panel qlist"><div class="ptitle">Daily Quests<small>' + new Date(+tk[0], +tk[1] - 1, +tk[2]).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) + '</small></div>';
    if (!recurring.length) h += '<div class="muted center">Nothing scheduled tonight.' + (S.quests.length ? '' : ' Tap <b>+ Add quest</b> to make your first one.') + '</div>';
    else recurring.forEach(function (q) { h += questRow(q, today, true); });
    h += '</div>';
    if (once.length) {
      h += '<div class="panel qlist"><div class="ptitle">Side Quests<small>One-time tasks, each adds charge</small></div>';
      once.forEach(function (q) { h += questRow(q, today, true); });
      h += '</div>';
    }
    var goals = E.nextGoal(S);
    if (goals[0]) h += '<div class="panel goal-strip" data-act="gojourney"><div class="row"><span class="gs-streak">\u2691</span><div style="flex:1;min-width:0"><div class="gs-s">' + esc(goals[0]) + '</div></div><span class="muted">\u203A</span></div></div>';
    h += eventCard();
    h += weeklyCard(false);
    if (others.length) {
      h += '<div class="panel" style="margin-top:14px"><div class="collapse-h" data-act="toggle-other"><span class="muted">Not due tonight or finished (' + others.length + ')</span><span>' + (ui.showOther ? '\u25B2' : '\u25BC') + '</span></div>';
      if (ui.showOther) others.forEach(function (q) { h += questRow(q, today, false); });
      h += '</div>';
    }
    return h;
  };
  function eventCard() {
    var ev = S.event; if (!ev) return '';
    var left = ev.end - Date.now(); if (left <= 0) return '';
    var r = E.eventReward(S), hrs = Math.floor(left / 3600000), mins = Math.floor((left % 3600000) / 60000);
    if (ev.done) return '<div class="panel event done"><div class="ptitle">Random Event</div><div class="center"><b>' + esc(ev.title) + '</b><br><span class="green">Complete. Nice work.</span></div></div>';
    return '<div class="panel event"><div class="ptitle">Random Event<small>Optional \u00B7 doesn\'t affect your streak</small></div>' +
      '<div class="ev-t">' + esc(ev.title) + '</div>' +
      '<div class="ev-m"><span class="ev-clock" data-end="' + ev.end + '">\u23F3 ' + hrs + 'h ' + mins + 'm left</span> \u00B7 +' + r.xp + ' XP \u00B7 \u25C6 ' + r.cr + ' \u00B7 <span class="shard">\u2B22 ' + r.shards + '</span>' + (ev.stat ? ' \u00B7 trains ' + ev.stat : '') + '</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn" data-act="evdone">Done</button><button class="btn ghost small" data-act="evskip">Skip</button></div></div>';
  }
  ACTIONS.evdone = function () {
    var evs = E.completeEvent(S); if (!evs) return;
    save(); render(); buzz(60);
    var e0 = evs[0]; toast('Event complete: +' + e0.xp + ' XP \u00B7 \u25C6 +' + e0.cr + ' \u00B7 \u2B22 +' + e0.shards);
    handleEvents(evs.slice(1)); checkProgress();
  };
  ACTIONS.evskip = function () { confirmBox('Skip this event? Another one may show up later.', 'Skip', function () { E.dismissEvent(S); save(); render(); }); };
  // v7.1: Rifts open and close on the map by themselves; tell the player when one breaks
  function checkRift() {
    if (!E.gatesTick) return;
    E.gatesTick(S);
    var br = E.gatesTakeNews(S);
    if (br) { save(); if (!ui.battle) render(); sfx('boss'); buzz([80, 60, 160]); sysMsg('Warning', 'DUNGEON BREAK', 'An unstable Rift in <b>' + esc(br.name) + '</b> was left open too long and tore wide. Creatures have escaped into the region.<br><br>Prices are up while it lasts, and escaped packs roam ' + esc(br.name) + '. Find the three packs marked on the map and drive them back.', 'crimson'); }
  }
  function checkVisitor() {
    var nv = E.rollVisitor(S);
    if (nv) { save(); if (!ui.battle) render(); var vd = E.visitorDef(nv.id); toast(vd.name + ' is in Veyl Harbor today. Find them in the town square.'); }
  }
  function checkEvent() {
    try { checkRift(); } catch (e) { }
    try { checkVisitor(); } catch (e) { }
    var ne = E.rollEvent(S);
    if (ne) { save(); if (!ui.battle && ui.tab === 'quests') render(); sysMsg('Random Event', 'NEW EVENT', '<b>' + esc(ne.title) + '</b><br><br>You have 24 hours. It\'s optional and won\'t touch your streak.'); }
    else if (S.event === null || (S.event && S.event.end <= Date.now())) { save(); }
  }
  setInterval(function () { if (!ui.battle && !modalStack.length) checkEvent(); }, 60000);
  ACTIONS.tab = function (v) { ui.tab = v; render(); $('#main').scrollTop = 0; };
  ACTIONS.gojourney = function () { ui.tab = 'journey'; render(); $('#main').scrollTop = 0; };
  ACTIONS['toggle-other'] = function () { ui.showOther = !ui.showOther; render(); };
  ACTIONS.toggle = function (id) {
    var q = S.quests.filter(function (x) { return x.id === id; })[0]; if (!q) return;
    var today = E.dayKey();
    if (E.isDoneToday(q, today)) {
      var r = E.undoQuest(S, id, today);
      if (!r.ok) { toast(r.why); return; }
      save(); render(); toast('Marked not done');
      return;
    }
    var evs = E.completeQuest(S, id, today);
    var qe = evs.filter(function (e) { return e.type === 'quest'; })[0];
    // v7.6: the gain shows inside the Tonight panel (no pop-up over the next quest)
    var gain = qe ? '+' + qe.xp + ' XP \u00B7 \u25C6 +' + qe.cr + ' \u00B7 \u03DF +' + qe.en + mythosCheer().replace('\n', ' \u00B7 ') : '';
    ui.qGain = gain && ui.tab === 'quests' ? { t: gain, at: Date.now() } : null;
    save(); render(); buzz(25); sfx('quest');
    if (qe && !ui.qGain) { var qc = E.questCharge(S, today); toast(gain + ' \u00B7 Charge ' + qc.n + '/' + qc.max + ' (+' + qc.rewardPct + '%)'); }
    if (ui.qGain) { var gk = ui.qGain.at; setTimeout(function () { if (ui.qGain && ui.qGain.at === gk) { ui.qGain = null; var g = document.querySelector('#main .tn-gain'); if (g) { g.classList.add('out'); setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 400); } } }, 5000); }
    handleEvents(evs);
    checkProgress();
  };
  // a party Mythos reacts now and then when a real quest gets done
  function mythosCheer() {
    if (Math.random() > 0.45) return '';
    var ids = (S.party && S.party.ids || []).filter(function (id) { return S.allies[id]; }); if (!ids.length) return '';
    var id = ids[Math.floor(Math.random() * ids.length)], nm = S.allies[id].nick || E.allyForm(id, S.allies[id].lvl).name;
    var lines = [' cheers you on.', ' looks proud of you.', ' bumps your hand.', ' lets out a happy cry.', ' feels stronger already.'];
    return '\n' + nm + lines[Math.floor(Math.random() * lines.length)];
  }
  ACTIONS['new'] = function () { questEditor(null); };
  ACTIONS.edit = function (id) { questEditor(S.quests.filter(function (q) { return q.id === id; })[0]); };

  function questEditor(q) {
    var isNew = !q;
    var f = q ? { title: q.title, note: q.note, rank: q.rank, type: q.type, days: q.days.slice(), stat: q.stat, remind: q.remind || '', timer: q.timer || 0, steps: q.steps || 0, streakStat: q.streakStat || '' }
      : { title: '', note: '', rank: 'D', type: 'daily', days: [new Date().getDay()], stat: '', remind: '', timer: 0, steps: 0, streakStat: '' };
    var o;
    function draw() {
      var r = E.questReward ? E.questReward(S, f.rank) : E.QUEST_REWARD[f.rank];
      var h = '<div class="panel"><div class="ptitle">' + (isNew ? 'New Quest' : 'Edit Quest') + '</div>' +
        '<div class="field"><label>Quest</label><input id="qe-title" maxlength="80" placeholder="e.g. 50 push-ups" value="' + esc(f.title) + '"></div>' +
        '<div class="field"><label>Note (optional)</label><input id="qe-note" maxlength="200" value="' + esc(f.note) + '"></div>' +
        '<div class="field"><label>Difficulty rank</label><div class="seg">' + E.RANKS.map(function (k) {
          return '<button class="small-seg ' + (f.rank === k ? 'on' : '') + '" data-f="rank" data-v="' + k + '">' + E.tierName(k) + '</button>'; }).join('') + '</div>' +
        '<div class="muted" style="margin-top:6px">Reward: +' + r.xp + ' XP \u00B7 \u25C6 ' + r.cr + ' crystals \u00B7 \u03DF ' + r.en + ' energy</div></div>' +
        '<div class="field"><label>Repeats</label><div class="seg">' + [['daily', 'Daily'], ['weekly', 'Some days'], ['once', 'One time']].map(function (t) {
          return '<button class="' + (f.type === t[0] ? 'on' : '') + '" data-f="type" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>';
      if (f.type === 'weekly') {
        h += '<div class="field"><label>Days</label><div class="seg">' + E.DAYS.map(function (d, i) {
          return '<button class="' + (f.days.indexOf(i) >= 0 ? 'on' : '') + '" data-f="day" data-v="' + i + '">' + d.charAt(0) + d.charAt(1) + '</button>'; }).join('') + '</div></div>';
      }
      h += '<div class="field"><label>Trains a stat (every 10 completions = +1)</label><div class="seg">' + [''].concat(E.STATS).map(function (k) {
        return '<button class="' + (f.stat === k ? 'on' : '') + '" data-f="stat" data-v="' + k + '">' + (k || 'None') + '</button>'; }).join('') + '</div></div>' +
        (f.type === 'once' ? '' : '<div class="field"><label>Streak reward (+1 at 3, 7, 14 and 30 days in a row, then every 30)</label><div class="seg">' + [''].concat(E.STATS).map(function (k) {
          return '<button class="' + (f.streakStat === k ? 'on' : '') + '" data-f="streakStat" data-v="' + k + '">' + (k || 'None') + '</button>'; }).join('') + '</div></div>') +
        '<div class="field"><label>Reminder time</label><div class="row"><button class="toggle ' + (f.remind ? 'on' : '') + '" data-f="remindOn" data-v="1"></button>' +
          (f.remind ? '<input id="qe-remind" type="time" value="' + esc(f.remind) + '" style="flex:1;margin-left:10px">' : '<span class="muted" style="margin-left:10px">Off. Turn on to get a notification at a set time.</span>') + '</div></div>' +
        '<div class="field"><label>Timed quest</label><div class="row"><button class="toggle ' + (f.timer ? 'on' : '') + '" data-f="timerOn" data-v="1"></button>' +
          (f.timer ? '<div class="stepper" style="margin-left:10px"><button class="btn small ghost" data-f="tmin" data-v="-5">\u22125</button><button class="btn small ghost" data-f="tmin" data-v="-1">\u22121</button>' +
            '<input id="qe-timer" type="number" min="1" max="600" step="1" value="' + f.timer + '"><span class="muted">min</span>' +
            '<button class="btn small ghost" data-f="tmin" data-v="1">+1</button><button class="btn small ghost" data-f="tmin" data-v="5">+5</button></div>'
            : '<span class="muted" style="margin-left:10px">Off. Turn on to run a timer that completes the quest.</span>') + '</div></div>' +
        '<div class="field"><label>Step quest (counted by your watch)</label><div class="row"><button class="toggle ' + (f.steps ? 'on' : '') + '" data-f="stepsOn" data-v="1"></button>' +
          (f.steps ? '<div class="stepper" style="margin-left:10px"><button class="btn small ghost" data-f="smin" data-v="-1000">\u22121k</button>' +
            '<input id="qe-steps" type="number" min="500" step="500" value="' + f.steps + '" style="width:80px"><span class="muted">steps</span>' +
            '<button class="btn small ghost" data-f="smin" data-v="1000">+1k</button></div>'
            : '<span class="muted" style="margin-left:10px">Off. Turn on to finish this quest when your watch counts enough steps.</span>') + '</div></div>' +
        '<div class="btns"><button class="btn" data-x="save">' + (isNew ? 'Accept Quest' : 'Save') + '</button></div>' +
        (isNew ? '' : '<div class="btns" style="margin-top:8px"><button class="btn danger small" data-x="del">Delete quest</button></div>') +
        '</div>';
      if (o) o.querySelector('.modal').innerHTML = h; else o = openModal(h, { top: true });
      Array.prototype.forEach.call(o.querySelectorAll('[data-f]'), function (b) {
        b.onclick = function () {
          keep();
          var k = b.getAttribute('data-f'), v = b.getAttribute('data-v');
          if (k === 'day') { v = +v; var i = f.days.indexOf(v); if (i >= 0) f.days.splice(i, 1); else f.days.push(v); }
          else if (k === 'remindOn') f.remind = f.remind ? '' : (q && q.remind) || '21:00';
          else if (k === 'timerOn') f.timer = f.timer ? 0 : (q && q.timer) || 15;
          else if (k === 'tmin') f.timer = Math.max(1, Math.min(600, (f.timer || 0) + (+v)));
          else if (k === 'stepsOn') f.steps = f.steps ? 0 : (q && q.steps) || 12000;
          else if (k === 'smin') f.steps = Math.max(500, Math.min(100000, (f.steps || 0) + (+v)));
          else f[k] = v;
          draw();
        };
      });
      o.querySelector('[data-x=save]').onclick = function () {
        keep();
        if (!f.title.trim()) { toast('Give the quest a name'); return; }
        if (f.type === 'weekly' && !f.days.length) { toast('Pick at least one day'); return; }
        if (isNew) E.addQuest(S, f, 'app'); else E.editQuest(S, q, f);
        save(); closeModal(o); render(); toast(isNew ? 'Quest accepted' : 'Quest updated');
      };
      var del = o.querySelector('[data-x=del]');
      if (del) del.onclick = function () {
        confirmBox('Delete "' + q.title + '"?', 'Delete', function () {
          E.removeQuest(S, q); save(); closeModal(o); render(); toast('Quest deleted');
        });
      };
    }
    function keep() {
      if (!o) return;
      f.title = o.querySelector('#qe-title').value;
      f.note = o.querySelector('#qe-note').value;
      var rm = o.querySelector('#qe-remind'); if (rm) f.remind = E.normRemind(rm.value) || f.remind;
      var tm = o.querySelector('#qe-timer'); if (tm) f.timer = E.normTimer(tm.value) || 1;
      var sm = o.querySelector('#qe-steps'); if (sm) f.steps = E.normSteps(sm.value) || f.steps;
    }
    draw();
  }

  function confirmBox(text, okLabel, fn, danger) {
    var o = openModal('<div class="panel"><div class="ptitle">Confirm</div><div class="center" style="margin:6px 0 16px">' + esc(text) + '</div>' +
      '<div class="btns"><button class="btn ghost" data-x="no">Cancel</button><button class="btn ' + (danger === false ? '' : 'danger') + '" data-x="yes">' + esc(okLabel) + '</button></div></div>');
    o.querySelector('[data-x=no]').onclick = function () { closeModal(o); };
    o.querySelector('[data-x=yes]').onclick = function () { closeModal(o); fn(); };
  }

  // ---------- STATUS ----------
  // v7.5: what the next levels bring, so the climb to Lv 250 always has a next step
  function climbPanel(p) {
    var L = p.level, ns = E.SKILLS.filter(function (k) { return k.eff && E.showLv(k.lvl) > L; }).sort(function (a, b) { return a.lvl - b.lvl; })[0];
    var mk = E.ascMarks ? E.ascMarks(S) : 0, nextMark = L < 120 ? 120 : Math.min(250, (Math.floor(L / 10) + 1) * 10);
    var rows = [];
    if (ns) rows.push('<div class="row"><span style="flex:1">Next skill: <b>' + esc(ns.name) + '</b></span><span class="muted small">Lv ' + E.showLv(ns.lvl) + '</span></div>');
    try { var jx = E.classNextUnlock(S); if (jx && E.classPath(S).length) rows.push('<div class="row"><span style="flex:1">Next job step: <b>' + esc(E.CLASS_TIER_NAMES[jx.tier]) + ' class</b>' + (jx.job ? ' <span class="muted small">(' + esc(jx.job.name) + ' job Lv ' + jx.job.have + '/' + jx.job.need + ')</span>' : '') + '</span><span class="muted small">Lv ' + E.showLv(jx.level) + '</span></div>'); } catch (e) { }
    if (L >= 110 || mk) rows.push('<div class="row"><span style="flex:1">Ascendant Marks: <b class="gold">' + mk + '/14</b> <span class="muted small">(+' + mk + '% attack and HP, +' + Math.floor(mk / 4) + '% crit)</span></span>' + (mk < 14 ? '<span class="muted small">next Lv ' + nextMark + '</span>' : '') + '</div>');
    else rows.push('<div class="row"><span style="flex:1">Ascendant Marks start at Lv 120: one every 10 levels, each +1% attack and HP.</span></div>');
    if (L >= E.showLv(E.PRESTIGE_LEVEL) && (p.prestige || 0) < E.MAX_PRESTIGE) rows.push('<div class="row"><span style="flex:1">Prestige now would give <b>+' + E.prestigeStats(S) + '</b> to every stat' + (L < 250 ? '; more if you climb higher first' : '') + '.</span></div>');
    if (L >= 250) rows.push('<div class="row"><span class="gold">You have reached the top level. Every mark and skill is yours.</span></div>');
    return '<div class="panel climb"><div class="ptitle">The Climb<small>What your next levels bring</small></div>' + rows.join('') + '</div>';
  }
  VIEWS.status = function () {
    if (ui.sview === 'class') return statusSwitch() + '<div class="view-title">Class</div>' + classView();
    var p = S.player, d = E.derived(S);
    var h = statusSwitch() + '<div class="view-title">Status Window</div>';
    h += '<div class="panel"><div class="hero-status">' + spriteImg(heroSprite(), 2.4) + '<button class="hero-banner" data-act="portrait">Change character</button></div><div class="status-grid">' +
      '<div><div class="k">Name</div><div class="v" data-act="rename" style="text-decoration:underline dotted">' + esc(p.name) + '</div></div>' +
      '<div><div class="k">Level</div><div class="v">' + p.level + '<small class="muted">/' + E.MAX_PLAYER_LVL + '</small></div></div>' +
      '<div><div class="k">Title</div><div class="v gold" data-act="title" style="text-decoration:underline dotted">' + (p.title ? esc(p.title) : 'None') + '</div></div>' +
      '<div><div class="k">Rank</div><div class="v">' + esc(rankName()) + '</div></div>' +
      '<div><div class="k">Class</div><div class="v">' + esc(E.className(S)) + '</div></div>' +
      '<div><div class="k">HP</div><div class="v red">' + d.maxHp + '</div></div>' +
      '<div><div class="k">MP</div><div class="v" style="color:#9fa8ff">' + d.maxMp + '</div></div>' +
      '<div><div class="k">Streak</div><div class="v gold">' + p.streak + ' (best ' + p.bestStreak + ')</div></div>' +
      '<div><div class="k">Quests done</div><div class="v">' + p.totalQuests + '</div></div></div></div>';
    h += climbPanel(p);
    h += '<div class="panel"><div class="ptitle">Stats</div>';
    h += '<div class="points">Available points: <b>' + p.points + '</b></div>';
    E.STATS.forEach(function (k) {
      var capped = p.stats[k] >= (E.STAT_CAP || 999);
      h += '<div class="stat-row"><div class="stat-name">' + k + '</div><div class="stat-val">' + p.stats[k] + '<small class="muted">/' + (E.STAT_CAP || '') + '</small></div>' +
        '<div class="stat-desc">' + esc(E.STAT_INFO[k]) + '<div class="train">' + (capped ? '<span class="gold">Maxed</span>' : 'Training ' + p.training[k] + '/10') + '</div></div>' +
        '<button class="plus" data-act="pt" data-arg="' + k + '"' + (p.points > 0 && !capped ? '' : ' disabled') + '>+</button></div>';
    });
    h += '</div>';
    h += '<div class="panel"><div class="ptitle">Combat</div><div class="status-grid">' +
      '<div><div class="k">Attack</div><div class="v">' + Math.round(d.atk) + '</div></div>' +
      '<div><div class="k">Skill power</div><div class="v">' + Math.round(d.mag) + '</div></div>' +
      '<div><div class="k">Defense</div><div class="v">' + Math.round(d.def) + '</div></div>' +
      '<div><div class="k">Critical</div><div class="v">' + d.crit.toFixed(1) + '%</div></div>' +
      '<div><div class="k">Dodge</div><div class="v">' + d.dodge.toFixed(1) + '%</div></div>' +
      '<div><div class="k">Double strike</div><div class="v">' + d.double.toFixed(1) + '%</div></div>' +
      '<div><div class="k">MP per turn</div><div class="v">' + d.mpRegen + '</div></div>' +
      '<div><div class="k">Crystal find</div><div class="v">+' + d.find + '%</div></div>' +
      '<div><div class="k">Weapon element</div><div class="v">' + (d.wEl ? elName(d.wEl) : 'None') + '</div></div>' +
      '<div><div class="k">Resistances</div><div class="v small">' + (Object.keys(d.res).length ? Object.keys(d.res).map(function (k) { return E.ELEMENTS[k].icon + ' ' + d.res[k] + '%'; }).join(' ') : 'None') + '</div></div></div></div>';
    h += '<div class="panel"><div class="ptitle">Skills</div>';
    // v8.1 QoL: only the next two locked skills show; the rest fold behind one line
    var lockedN = 0, hidden = 0;
    E.SKILLS.forEach(function (k) {
      var lk = E._i.plv(S) < k.lvl;
      if (lk && ++lockedN > 2 && !ui.allSkills) { hidden++; return; }
      h += '<div class="skill' + (lk ? ' locked' : '') + '"><div class="row"><span class="sn">' + esc(k.name) + '</span><span class="spacer"></span><span class="muted">' +
        (lk ? 'Unlocks at Lv ' + E.showLv(k.lvl) : k.mp + ' MP') + '</span></div><div class="sd">' + esc(k.desc) + '</div></div>';
    });
    if (hidden) h += '<button class="btn ghost small" data-act="allskills" style="width:100%;margin-top:6px">Show ' + hidden + ' later skill' + (hidden === 1 ? '' : 's') + '</button>';
    else if (ui.allSkills && lockedN > 2) h += '<button class="btn ghost small" data-act="allskills" style="width:100%;margin-top:6px">Show fewer</button>';
    h += '</div>';
    return h;
  };
  ACTIONS.allskills = function () { ui.allSkills = !ui.allSkills; render(); };
  ACTIONS.pt = function (k) { if (E.assignPoint(S, k, 1)) { save(); render(); buzz(15); } };
  // v5.1: element aura for a form's art. stage 0 is faint, 1 is stronger, 2 (final) is strongest; legendaries add a gold ring.
  var AURA_EC = { fire: '#ff7a2e', water: '#3d8bff', earth: '#c79352', frost: '#6fe3ff', storm: '#ffe14d', light: '#fff2b0', shadow: '#b36bff' };
  function auraHtml(a, stage, small) {
    var legend = a.rarity === 'legendary' || a.rarity === 'mythic', el = AURA_EC[a.el] ? a.el : 'fire', ec = AURA_EC[el];
    var ultS = (stage | 0) >= 3;
    stage = Math.max(0, Math.min(2, stage | 0)); if (legend) stage = 2;
    var CH = { frost: '\u2744', light: '\u2726' }, nP = (small ? [2, 4, 6][stage] : [5, 9, 13][stage] + (legend ? 5 : 0)) + (ultS ? (small ? 3 : 8) : 0), parts = '';
    for (var pi = 0; pi < nP; pi++) parts += '<i style="--d:' + ((pi * 0.41) % 3.2).toFixed(2) + 's;--x:' + ((pi * 37 + 7) % 100) + '%;--y:' + ((pi * 53 + 11) % 100) + '%;--s:' + (0.6 + (pi * 7 % 5) / 6).toFixed(2) + ';--r:' + ((pi * 47) % 360) + 'deg">' + (CH[el] || '') + '</i>';
    var extra = stage < 2 ? '' : ({ water: '<div class="aw-ripple"></div><div class="aw-ripple r2"></div>', light: '<div class="al-rays"></div>', earth: '<div class="ae-ground"></div>',
      storm: '<div class="as-bolt b1"></div><div class="as-bolt b2"></div>' + (small ? '' : '<div class="as-bolt b3"></div><div class="as-bolt b4"></div>'), shadow: '<div class="ash-smoke"></div>', fire: '<div class="af-heat"></div>', frost: '<div class="afr-mist"></div>' }[el] || '');
    return '<div class="aura a-s' + stage + (ultS ? ' a-ult' : '') + (legend ? ' a-legend' : '') + (a.mythic ? ' a-mythic' : '') + (stage >= 2 ? ' a-final' : '') + ' el-' + el + '" style="--ac:' + ec + '">' + (stage ? '<div class="aura-ring"></div>' : '') + '<div class="aura-pulse"></div>' +
      extra + (legend && !small ? '<div class="aura-ring2"></div>' : '') + '<div class="aura-parts">' + parts + '</div></div>';
  }
  // v5.1: tap a Mythos to hear its cry (silent when sound effects are off or muted)
  function mythosCry(id, F) {
    try { var d = E.allyDef(id); if (window.SFX && SFX.cry) SFX.cry(id, d.el, F ? F.idx : 0, d.rarity === 'legendary' || d.rarity === 'mythic', F && F.route); } catch (e) { }
  }
  function bindCry(root, id, F, sel) {
    var el = root.querySelector(sel); if (!el) return;
    el.addEventListener('click', function () { mythosCry(id, F); el.classList.remove('crying'); void el.offsetWidth; el.classList.add('crying'); });
  }
  // v5.1: Mythos cry as they enter a battle; a party arriving together cries one after another
  function unitCry(u) { var m = /_\d([bc])$/.exec(u.key || ''); mythosCry(u.id, { idx: u.form | 0, route: m ? m[1] : 'a' }); }
  function partyCries(b) {
    (b.allies || []).filter(function (a) { return a.hp > 0; }).slice(0, 5).forEach(function (a, i) { setTimeout(function () { if (ui.battle === b) unitCry(a); }, 500 + i * 650); });
  }
  function auraArt(id, F, px) {
    return '<div class="aura-wrap' + (px < 90 ? ' sm' : '') + '" style="width:' + px + 'px;height:' + px + 'px">' + auraHtml(E.allyDef(id), F.idx | 0, px < 90) + artImg(spiritArt(id, F.art), px) + '</div>';
  }
  // v4.3: holographic card. The 2D art sits in a card that tilts toward your finger, with depth, a moving shine and a foil sheen.
  function holoCard(id, F, a) {
    var own = S.allies[id], R = E.SPIRIT_RARITY[a.rarity] || {}, tier = own.tier || 0;
    // v5.1: every form gets an animated aura shaped by its element; it grows stronger with each evolution.
    var legend = a.rarity === 'legendary' || a.rarity === 'mythic', aura = auraHtml(a, F.idx | 0, false);
    return '<div class="holo r-' + a.rarity + (tier ? ' t' + tier : '') + (aura ? ' has-aura' : '') + '" style="--rc:' + (R.color || a.color) + '">' + aura + '<div class="holo-in">' +
      '<div class="holo-bg"></div><div class="holo-art">' + artImg(spiritArt(id, F.idx), 150) + '</div>' +
      '<div class="holo-name">' + esc(F.name) + '</div><div class="holo-lv">Lv ' + own.lvl + (tier ? ' ' + '\u2605'.repeat(tier) : '') + '</div>' +
      '<div class="holo-foil"></div><div class="holo-shine"></div></div></div>';
  }
  function holoBind(el) {
    var inner = el.querySelector('.holo-in'), raf = null, tx = 0, ty = 0, cx = 0, cy = 0, idle = true, t0 = Date.now();
    var setT = function (x, y) {
      inner.style.transform = 'rotateY(' + (x * 18).toFixed(2) + 'deg) rotateX(' + (-y * 16).toFixed(2) + 'deg)';
      el.style.setProperty('--mx', (50 + x * 50).toFixed(1) + '%'); el.style.setProperty('--my', (50 + y * 50).toFixed(1) + '%');
      el.style.setProperty('--ang', (135 + x * 60).toFixed(1) + 'deg');
      var art = el.querySelector('.holo-art'); if (art) art.style.transform = 'translateZ(40px) translate(' + (x * 6).toFixed(1) + 'px,' + (y * 6).toFixed(1) + 'px)';
    };
    var loop = function () {
      if (!el.isConnected) return;
      if (idle) { var k = (Date.now() - t0) / 1000; tx = Math.sin(k * 0.9) * 0.35; ty = Math.cos(k * 0.7) * 0.25; }
      cx += (tx - cx) * 0.15; cy += (ty - cy) * 0.15; setT(cx, cy);
      raf = requestAnimationFrame(loop);
    };
    var move = function (ev) {
      var p = ev.touches ? ev.touches[0] : ev, r = el.getBoundingClientRect();
      if (!r.width) return;
      tx = Math.max(-1, Math.min(1, ((p.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((p.clientY - r.top) / r.height - 0.5) * 2));
      idle = false; if (ev.cancelable) ev.preventDefault();
    };
    var end = function () { idle = true; t0 = Date.now(); };
    el.addEventListener('touchstart', move, { passive: false }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end);
    el.addEventListener('mousemove', move); el.addEventListener('mouseleave', end);
    if (window.requestAnimationFrame) raf = requestAnimationFrame(loop);
  }
  function nickModal(id) {
    var own = S.allies[id]; if (!own) return;
    var sp = _allyForm(id, own.lvl).name;
    var o = openModal('<div class="panel"><div class="ptitle">Nickname<small>' + esc(sp) + '</small></div><div class="field"><input id="nk" maxlength="18" placeholder="' + esc(sp) + '" value="' + esc(own.nick || '') + '"></div>' +
      '<div class="muted small">Up to 18 letters. Leave it empty to use ' + esc(sp) + ' again.</div>' +
      '<div class="btns"><button class="btn" data-x="ok">Save</button>' + (own.nick ? '<button class="btn ghost" data-x="clear">Remove nickname</button>' : '') + '<button class="btn ghost" data-x="no">Cancel</button></div></div>', { top: true });
    var done = function (v) { var r = E.setNickname(S, id, v); if (r.error) return toast(r.error); save(); closeModal(o); render(); toast(r.nick ? sp + ' is now ' + r.nick : 'Nickname removed'); ACTIONS.spirit(id); };
    o.querySelector('[data-x=ok]').onclick = function () { done(o.querySelector('#nk').value); };
    var cl = o.querySelector('[data-x=clear]'); if (cl) cl.onclick = function () { done(''); };
    o.querySelector('[data-x=no]').onclick = function () { closeModal(o); ACTIONS.spirit(id); };
    setTimeout(function () { var i = o.querySelector('#nk'); if (i) i.focus(); }, 50);
  }
  ACTIONS.rename = function () {
    var o = openModal('<div class="panel"><div class="ptitle">Your Hunter Name</div><div class="field"><input id="nm" maxlength="24" value="' + esc(S.player.name) + '"></div>' +
      '<div class="btns"><button class="btn" data-x="ok">Save</button></div></div>', { top: true });
    o.querySelector('[data-x=ok]').onclick = function () {
      var v = o.querySelector('#nm').value.replace(/[<>\u0000-\u001f]/g, '').trim(); if (v) S.player.name = v.slice(0, 24);
      save(); closeModal(o); render(); if (v) toast('The System will call you ' + S.player.name);
    };
  };

  // ---------- GATES ----------
  function elName(el) { var x = E.ELEMENTS[el]; return x ? '<span style="color:' + x.color + '">' + x.icon + ' ' + x.name + '</span>' : 'None'; }
  function elementGuide() {
    return '<div class="panel"><div class="ptitle">Elements</div>' +
      '<div class="eg">' + ['water', 'fire', 'frost', 'earth', 'storm'].map(function (k) { return elName(k) + ' beats ' + elName(E.BEATS[k]); }).join('<br>') + '<br>' +
      elName('light') + ' and ' + elName('shadow') + ' beat each other</div>' +
      '<div class="muted small" style="margin:6px 0 10px">A strong hit does 50% more damage. Enemies take less from their own element. Weapons can carry an element, and armor can resist one.</div>' +
      '<div class="ptitle" style="margin-top:4px">Status effects</div>' +
      ['burn', 'poison', 'freeze', 'shock', 'soak', 'crush'].map(function (k) { var st = E.STATUS[k]; return '<div class="sline"><b>' + st.icon + ' ' + st.name + '</b> ' + esc(st.desc) + '</div>'; }).join('') +
      '<div class="muted small" style="margin-top:8px">Cures: a <b>Potion</b> clears Burn and Poison. A <b>Cleansing Tonic</b> clears everything, even while frozen. Light Mythos with a cleanse (like Aeli, Rahmi and Seraphis) clear one status each turn. Soak and Crush wear off after 2 turns. Effects also wear off on their own.</div></div>';
  }
  ACTIONS.enter = function (i) {
    var g = E.GATES[+i];
    if (S.dungeon) { if (S.dungeon.gi === +i) openDungeon(); else toast('You are still inside ' + E.GATES[S.dungeon.gi].name + '. Finish or leave it first.'); return; }
    var go = function () {
      if (S.player.energy < g.cost) { toast('Not enough energy. Finish quests to earn more.'); return; }
      S.gateSeen = S.gateSeen || {};
      if (!S.gateSeen[+i]) { S.gateSeen[+i] = true; save(); taleModal(+i, go); return; }
      startDungeonUi(E.startDungeon(S, +i, false));
    };
    if (E._i.plv(S) < g.rec) confirmBox('This Gate is above your level. Enter anyway?', 'Enter', go);
    else go();
  };

  // ---------- BATTLE (animated) ----------
  var battleEl = null, stageEl = null, unitEls = {}, anim = { busy: false, skip: false };
  var SPRITE_SCALE = 3;

  function playerLook() {
    var w = E.equipped(S, 'weapon'), a = E.equipped(S, 'armor');
    return { weapon: w ? w.type : 'sword', armor: a ? a.type : 'leather', weaponRarity: w ? w.rarity : 'common', armorRarity: a ? a.rarity : 'common' };
  }
  /** Spirit sprite for its current form. Evolved forms have bigger canvases but grow only a little on screen. */
  function spiritSprite(id, form) { return spiritArt(id, form); }
  function spiritScale(base, sp, form, inBattle) { return base * 32 / sp.w * (inBattle ? [1, 1.08, 1.16] : [1, 1.15, 1.32])[parseInt(form, 10) || 0]; }
  function spiritImg(id, form, base) { var sp = spiritSprite(id, form); return spriteImg(sp, spiritScale(base, sp, form)); }
  // v7.7.1: a live picture that fails to load falls back to the built-in one, so a creature never shows as an empty space
  window.__imgFb = function (im) { var fb = im.getAttribute('data-fb'); if (fb && im.getAttribute('src') !== fb) im.setAttribute('src', fb); else im.onerror = null; };
  function spriteImg(sp, scale, flip) {
    return '<img class="pix" decoding="sync" src="' + sp.url + '"' + (sp.fb ? ' data-fb="' + sp.fb + '" onerror="__imgFb(this)"' : '') + ' style="width:' + sp.w * scale + 'px;height:' + sp.h * scale + 'px' + (flip ? ';transform:scaleX(-1)' : '') + (sp.hue ? ';filter:hue-rotate(' + sp.hue + 'deg) saturate(1.2)' : '') + '">';
  }

  // v7.6.1: every fighter gets a box of its own (in pixels of the stage), so no name, bar or creature overlaps another.
  // Front row stands just above the battle log, the back row higher up, in the open sky. The hero is a framed card in the
  // top left corner under the title bar; allies fill the left half, foes the right half. Sprites shrink to fit their box,
  // and each label is exactly as wide as its box.
  var LBL_E = 80, LBL_A = 48, LOG_H = 34;
  function stageWH() { return { w: (stageEl && stageEl.clientWidth) || 360, h: (stageEl && stageEl.clientHeight) || 480 }; }
  function stageUnit() { var z = stageWH(); return Math.max(0.6, Math.min(z.w / 400, z.h / 560, 1.4)); }
  function battleLayout(b, nE, boss, nA) {
    var z = stageWH(), W = z.w, H = z.h, U = stageUnit();
    // title bar, and the boss bar under it (v7.7.1: measured, since a long boss name can take two lines)
    var bbEl = boss && battleEl && battleEl.querySelector('.b-bossbar'), bbH = bbEl ? bbEl.offsetHeight || 0 : 0;
    var top = 60 + (boss ? Math.max(56, bbH + 8) : 0);
    try { if (bbEl && bbH && stageEl) { var sr = stageEl.getBoundingClientRect(), br = bbEl.getBoundingClientRect(); if (br.bottom > sr.top) top = Math.max(top, Math.round(br.bottom - sr.top + 6)); } } catch (e) { }
    var cardW = Math.round(66 * U), cardH = Math.round(82 * U), heroBox = { x: 8, y: top + 4, w: cardW, h: cardH };
    var floor = LOG_H + 10;
    // one side's two rows: the front row on the floor, the back row above the front row's label and creature
    function rows(lbl, two, want0, want1, topY) {
      var room = H - topY - floor - 6;
      if (!two) return { f: Math.max(30, Math.min(want0, room - lbl)), b: 0, bb: 0 };
      var free = room - 2 * lbl - 12, f = Math.max(34, Math.min(want0, free * 0.58)), k = Math.max(28, Math.min(want1, free - f));
      return { f: f, b: k, bb: floor + lbl + f + 12 };
    }
    var mid = W * 0.5, E = [], A = [];
    function box(x0, x1, base, hMax, s, row) { return { x0: Math.round(x0), x1: Math.round(x1), w: Math.round(x1 - x0), base: Math.round(base), hMax: Math.max(24, Math.round(hMax)), s: s || 1, row: row }; }
    var eTwo = !boss && nE >= 2, er = rows(boss ? 4 : LBL_E, eTwo, boss ? 250 * U : 132 * U, 108 * U, top);
    if (boss || nE <= 1) E = [box(mid + 4, W - 14, floor, er.f, 1, 0)];   // room for a big creature's breathing motion
    else if (nE === 2) E = [box(mid + 2, W * 0.86, floor, er.f, 1, 0), box(W * 0.62, W - 4, er.bb, er.b, 1, 1)];
    else E = [box(mid + 2, W * 0.745, floor, er.f, 1, 0), box(W * 0.6, W * 0.94, er.bb, er.b, 1, 1), box(W * 0.755, W - 4, floor, er.f, 1, 0)];
    // allies stay clear of the hero card in the top left, and of the boss bar when there is one
    var aTop = Math.max(boss ? top + 8 : 60, 0), ar = rows(LBL_A, nA >= 2, 124 * U, 104 * U, aTop);
    var aL = 6, aR = mid - 6;
    A = [box(aL, aR, floor, ar.f, 1, 0)];
    if (nA >= 2 && H - (ar.bb + ar.b) < aTop + 2) {
      // v7.7.1: no room for a back row under the boss bar (small screens): two allies side by side on the floor
      var one = rows(LBL_A, false, 100 * U, 0, aTop), half = (aR - aL) / 2;
      A = [box(aL, aL + half - 2, floor, one.f, 1, 0), box(aL + half + 2, aR, floor, one.f, 1, 0)];
    } else if (nA >= 2) A.push(box(heroBox.x + heroBox.w + 8, aR, ar.bb, ar.b, 1, 1));
    for (var k = A.length; k < 3; k++) A.push(A[A.length - 1]);
    return { W: W, H: H, U: U, E: E, A: A, hero: heroBox };
  }
  /** Fits a sprite into its box: as tall as wanted, but never taller or wider than the box. Returns the slot for unitHtml. */
  function fitSlot(bx, sp, wantH) {
    var Z = stageWH(), ar = (sp.w || 48) / (sp.h || 48), h = Math.min(wantH * bx.s, bx.hMax), wpx = h * ar;
    if (wpx > bx.w) { h = bx.w / ar; wpx = bx.w; }
    return { l: (bx.x0 + bx.w / 2) / Z.w * 100, b: bx.base / Z.h * 100, px: bx.base, scale: h / (sp.h || 48), lw: Math.max(56, Math.min(bx.w - 4, 132)), row: bx.row };
  }

  function elBadge(el) { var E1 = el && E.ELEMENTS[el]; return E1 ? '<span class="elb" style="color:' + E1.color + '" title="' + E1.name + '">' + E1.icon + '</span>' : ''; }
  function enemyStatuses(e) {
    var o = [];
    if (e.burn > 0) o.push('burn'); if (e.poison > 0) o.push('poison'); if (e.stun > 0) o.push('freeze'); if (e.shock > 0) o.push('shock'); if (e.crush > 0) o.push('crush');
    if (e.weak > 0) o.push('weak');
    return o;
  }
  function stBadges(list) {
    return (list || []).map(function (k) { var st = E.STATUS[k]; return '<span class="stb st-' + k + '">' + (st ? st.icon : '\u2B07') + '</span>'; }).join('');
  }
  var INTENT = { atk: ['mailed-fist', '#ff8a8a', 'Attack'], heavy: ['broadsword', '#ff3b5c', 'Heavy blow'], status: ['magic-swirl', '#d08aff', 'Element strike'], guard: ['checked-shield', '#7fd4ff', 'Guard'], sweep: ['star-swirl', '#ff6a3a', 'Hits everyone'], rally: ['upgrade', '#ffd45a', 'Rally'] };
  function intentChip(e) {
    if (!e || e.hp <= 0 || !e.intent || !ui.battle || ui.battle.over) return '';
    var I = INTENT[e.intent] || INTENT.atk, lb = e.intent === 'heavy' && e.sig ? e.sig : I[2];
    return '<div class="intent i-' + e.intent + '" title="' + esc(lb) + '">' + Art3.icon(I[0], I[1], 14) + '<span>' + esc(lb) + '</span></div>';
  }
  function brkHtml(e) { if (!e || e.hp <= 0 || e.noBreak) return ''; return '<div class="bar brk' + (e.broken > 0 ? ' on' : '') + '" title="Break"><i style="width:' + (e.broken > 0 ? 100 : Math.min(100, e.brk || 0)) + '%"></i></div>'; }
  function unitHtml(id, sp, scale, name, hp, maxHp, cls, slot, flip, badges, intent, extra) {
    // v7.6 review: the unit itself sets no z-index, so every name and health bar can sit above every creature
    return '<div class="unit ' + cls + '" data-u="' + id + '" style="left:' + slot.l + '%;bottom:' + slot.b + '%' + (slot.lw ? ';--lw:' + slot.lw + 'px' : '') + '">' +
      '<div class="tgtmark">\u25BC</div>' +
      '<div class="spr" style="z-index:' + (20 - Math.round(slot.b / 2)) + '">' + spriteImg(sp, slot.scale != null ? slot.scale : scale, flip) + '</div>' +
      '<div class="uinfo">' + (intent || '') + '<div class="un">' + (badges || '') + esc(name) + '</div><div class="bar ' + (cls.indexOf('enemy') >= 0 ? 'hp' : 'ally') + '"><i style="width:' + (hp / maxHp * 100) + '%"></i></div>' + (extra || '') + '</div></div>';
  }

  function allyUnitHtml(id, a, bx) {
    var asp = spiritSprite(a.id, a.form), want = 124 * stageUnit() * [0.88, 0.96, 1.04, 1.1][parseInt(a.form, 10) || 0];
    return unitHtml(id, asp, 1, a.name, a.hp, a.maxHp, 'ally spirit form' + (a.form || 0), fitSlot(bx, asp, want), false, elBadge(a.el));
  }
  function buildStage(b, enemies) {
    var g = E.GATES[b.gate];
    var h = '<div class="floor"></div><div class="ground"></div>';
    var live = enemies.filter(function (e) { return e.hp > 0; });
    var isBoss = live.length === 1 && (live[0].boss || live[0].raidBoss);
    var nA = b.allies.filter(function (a) { return a.hp > 0; }).length;
    var L = ui.blay = battleLayout(b, live.length, isBoss, nA), U = L.U, ei = 0;
    enemies.forEach(function (e, i) {
      if (e.hp <= 0) return;
      var bx = L.E[Math.min(ei++, L.E.length - 1)];
      var sp = monsterSprite(e), lab = e.name + ' Lv' + E.showLv(e.lvl), badges = elBadge(e.el) + stBadges(enemyStatuses(e));
      if (/^(v|t|p):/.test(e.sprite || '')) { // people fight as framed portraits, like the hero, not as heads on the grass
        var cw = Math.min(bx.w - 8, Math.round((e.boss ? 124 : 100) * U)), ch = Math.min(bx.hMax, Math.round(cw * 1.26)); cw = Math.round(ch / 1.26);
        var ps = { l: (bx.x0 + bx.w / 2) / L.W * 100, b: bx.base / L.H * 100, scale: 1, lw: Math.max(56, Math.min(bx.w - 4, 132)) };
        h += unitHtml('E' + i, sp, 1, lab, e.hp, e.maxHp, 'enemy pcard-u' + (e.boss ? ' boss' : '') + (i === ui.target ? ' sel' : ''), ps, false, badges, intentChip(e), brkHtml(e))
          .replace(/<div class="spr"[^>]*>[\s\S]*?<\/div><div class="uinfo">/, '<div class="spr hcard ecard" style="width:' + cw + 'px;height:' + ch + 'px"><img src="' + sp.url + '" alt=""></div><div class="uinfo">');
        return;
      }
      var want = (e.boss || e.raidBoss ? 250 : e.elite || e.alpha ? 150 : 128) * U;
      h += unitHtml('E' + i, sp, 1, lab, e.hp, e.maxHp, 'enemy' + (e.boss ? ' boss' : '') + (e.elite ? ' elite' : '') + (e.alpha ? ' alpha' : '') + (e.rage ? ' rage' : '') + (e.raidBoss ? ' raidboss' : '') + (i === ui.target ? ' sel' : ''), fitSlot(bx, sp, want), false, badges, intentChip(e), brkHtml(e));
    });
    var ai = 0;
    b.allies.forEach(function (a, i) {
      if (a.hp <= 0) return;
      h += allyUnitHtml('A' + i, a, L.A[Math.min(ai++, L.A.length - 1)]);
    });
    // the hero: a framed card in the top left corner. Its health is in the dock below; statuses show on the card.
    var hb = L.hero, hst = elBadge(b.d.wEl) + stBadges(b.st ? E.playerStatuses(b) : []);
    h += '<div class="unit ally hero hcard-u" data-u="P" style="left:' + hb.x + 'px;top:' + hb.y + 'px;--cc:' + E.classColor(S) + '"><div class="spr hcard" style="width:' + hb.w + 'px;height:' + hb.h + 'px"><img src="' + heroFaceUrl() + '" alt=""><span class="hc-n">' + esc(S.player.name) + '</span>' +
      '<span class="hc-st">' + hst + '</span></div></div>';
    h += '<div class="fxl"></div>';
    // v7.7.1: keep the same picture elements between turns. Rebuilding made every creature decode its picture again,
    // and on a busy phone at 4x that could leave some of them blank for a moment.
    var oldImgs = {};
    Array.prototype.forEach.call(stageEl.querySelectorAll('.unit .spr img'), function (im) { var k = im.getAttribute('src'); (oldImgs[k] = oldImgs[k] || []).push(im); });
    stageEl.innerHTML = h;
    Array.prototype.forEach.call(stageEl.querySelectorAll('.unit .spr img'), function (im) {
      var k = im.getAttribute('src'), old = oldImgs[k] && oldImgs[k].shift();
      if (!old || !old.complete || !old.naturalWidth) return;
      while (old.attributes.length) old.removeAttribute(old.attributes[0].name);
      for (var ai2 = 0; ai2 < im.attributes.length; ai2++) old.setAttribute(im.attributes[ai2].name, im.attributes[ai2].value);
      im.parentNode.replaceChild(old, im);
    });
    holdBattleArt(b, enemies);
    stageEl.style.setProperty('--gc', g.color);
    stageEl.classList.add('bgd'); stageEl.style.setProperty('--bgimg', 'url("' + bgUrl(battleBgKey(b)) + '")');
    unitEls = {};
    Array.prototype.forEach.call(stageEl.querySelectorAll('[data-u]'), function (el) {
      unitEls[el.getAttribute('data-u')] = el;
      if (el.classList.contains('enemy')) el.onclick = function () {
        if (anim.busy) { anim.skip = true; return; }
        var i = +el.getAttribute('data-u').slice(1);
        if (ui.battle.enemies[i] && ui.battle.enemies[i].hp > 0) { ui.target = i; markTarget(); }
      };
    });
  }
  // v7.7.1: decode every picture in the fight up front and keep them until the fight ends (one fight's worth only)
  var bArt = { key: null, imgs: [] };
  function holdBattleArt(b, enemies) {
    var urls = [];
    (enemies || []).forEach(function (e) { var sp = monsterSprite(e); if (sp && sp.url) urls.push(sp.url); });
    (b.allies || []).forEach(function (a) { var sp = spiritSprite(a.id, a.form); if (sp && sp.url) urls.push(sp.url); });
    if (bArt.key !== ui.battle) { bArt.key = ui.battle; bArt.imgs = []; }
    var have = {}; bArt.imgs.forEach(function (im) { have[im.__u] = 1; });
    urls.forEach(function (u) {
      if (have[u] || /^data:/.test(u)) return; have[u] = 1;
      var im = new Image(); im.__u = u; im.decoding = 'sync'; im.src = u; if (im.decode) im.decode().catch(function () { });
      bArt.imgs.push(im);
    });
    if (bArt.imgs.length > 40) bArt.imgs = bArt.imgs.slice(-40);
  }
  function releaseBattleArt() { bArt.key = null; bArt.imgs = []; }
  function markTarget() {
    Object.keys(unitEls).forEach(function (k) { if (k.charAt(0) === 'E') unitEls[k].classList.toggle('sel', k === 'E' + ui.target); });
  }

  function renderBattle(first) {
    var b = ui.battle;
    if (!b) { if (battleEl) { battleEl.remove(); battleEl = null; stageEl = null; } releaseBattleArt(); return; }
    var g = E.GATES[b.gate];
    if (!battleEl) {
      battleEl = document.createElement('div'); battleEl.className = 'battle'; document.body.appendChild(battleEl);
      battleEl.innerHTML = '<div class="b-scene"><div class="stage"></div><div class="b-top"></div><div class="b-bossbar"></div><div class="b-log" id="blog"></div><div class="b-strike"></div></div><div class="b-dock"><div class="b-player"></div><div class="b-ctrl"></div></div>';
      battleEl.querySelector('#blog').onclick = function (ev) { ev.stopPropagation(); this.classList.toggle('open'); this.scrollTop = this.scrollHeight; };
      stageEl = battleEl.querySelector('.stage');
      stageEl.onclick = function () { if (anim.busy) anim.skip = true; };
    }
    battleEl.style.setProperty('--gc', g.color);
    var bk = battleKind(b); battleEl.style.setProperty('--kc', bk.color); battleEl.setAttribute('data-kind', bk.k);
    if (window.SFX && !S.settings.mute) moodMusic();
    var aliveE = E.living(b.enemies);
    if (!b.enemies[ui.target] || b.enemies[ui.target].hp <= 0) ui.target = aliveE.length ? b.enemies.indexOf(aliveE[0]) : 0;
    var kind = b.rift ? 'RIFT' : b.contract ? 'CONTRACT' : '';
    battleEl.querySelector('.b-top').innerHTML = '<div class="b-kind">' + bk.label + '</div><div class="gn">' + esc(b.title || g.name) + '</div><div class="wv">' +
      (b.over && b.won ? 'WON' : b.raid ? 'RAID \u00B7 T' + Math.min(b.turn, b.raid.turns) + '/' + b.raid.turns : b.hold ? 'HOLD ' + Math.min(b.turn, b.hold) + '/' + b.hold : b.swift ? 'T' + b.turn + '/' + b.swift : b.contract ? 'CONTRACT' : b.droom != null ? dunRoomLabel() : b.tower ? 'FLOOR ' + b.tower : (b.wild || b.binder || b.visitor || b.friendDuel || b.guild) ? 'FIGHT' : b.wave >= b.waves - 1 ? (b.rift ? 'WARDEN' : 'BOSS') : (kind ? kind + ' ' : '') + 'WAVE ' + (b.wave + 1) + '/' + b.waves) + (b.hold || b.swift || b.raid ? '' : ' \u00B7 T' + b.turn) + '</div>' +
      '<button class="spd" data-b="speed">' + (S.settings.battleSpeed || 2) + 'x</button>' +
      '<button class="spd auto' + (S.settings.autoBattle ? ' on' : '') + '" data-b="auto">AUTO</button>';
    renderBossBar(b);
    buildStage(b, b.enemies);
    if (first) partyCries(b);
    renderLog();
    renderPlayerBars();
    renderControls();
    bindBattle();
  }
  function renderBossBar(b) {
    var el = battleEl && battleEl.querySelector('.b-bossbar'); if (!el) return;
    var bo = (b.enemies || []).filter(function (e) { return (e.boss || e.raidBoss) && e.hp > 0; })[0];
    if (!bo) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    el.innerHTML = '<div class="bb-n">' + elBadge(bo.el) + esc(bo.name) + ' <span>Lv ' + E.showLv(bo.lvl) + '</span>' + (bo.alpha ? ' <b class="bb-al" title="A bigger, stronger Mythos that keeps this place. Its kind can be caught in the wild.">ALPHA' + (bo.alphaOf ? ' \u00B7 ' + esc(bo.alphaOf) : '') + '</b>' : '') + (bo.phase === 2 ? ' <b class="bb-ph">ENRAGED</b>' : '') + intentChip(bo) + (bo.broken > 0 ? ' <b class="bb-br">BROKEN</b>' : '') + '</div><div class="bb-bar"><i style="width:' + Math.max(0, bo.hp / bo.maxHp * 100) + '%"></i></div>' + brkHtml(bo);
    el.setAttribute('data-bi', b.enemies.indexOf(bo));
  }
  function renderLog() {
    var lg = battleEl.querySelector('#blog'), b = ui.battle;
    lg.innerHTML = b.log.slice(-30).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('');
    lg.scrollTop = lg.scrollHeight;
  }
  function renderPlayerBars(hp, mp) {
    var b = ui.battle, d = b.d, p = S.player;
    hp = hp === undefined ? b.hp : hp; mp = mp === undefined ? b.mp : mp;
    var sp = Math.min(100, (b.surge || 0) / E.SURGE_MAX * 100);
    battleEl.querySelector('.b-player').innerHTML =
      '<div class="bp-main"><div class="bp-face" style="--sp:' + sp + '%"><img src="' + heroFaceUrl() + '" alt=""></div><div class="bp-bars">' +
      '<div class="bp-l"><b>' + esc(S.player.name) + '</b><span>HP ' + hp + '/' + d.maxHp + '</span><span>MP ' + mp + '/' + d.maxMp + '</span></div>' +
      '<div class="bar hp"><i style="width:' + (hp / d.maxHp * 100) + '%"></i></div><div class="bar mp"><i style="width:' + (mp / d.maxMp * 100) + '%"></i></div></div></div>' +
      '<div class="row bp-chips"><span class="bpc" title="Potions">' + GI('health-potion', '#ff6a8a', 13) + p.potions + '</span><span class="bpc" title="Cleansing Tonics">' + GI('sparkles', '#7fe0c0', 13) + (p.tonics || 0) + '</span><span class="bpc" title="Crystals">' + curIco('cur_cr') + p.crystals + '</span>' +
      (b.st ? E.playerStatuses(b).map(function (k) { return '<span class="stl st-' + k + '">' + E.STATUS[k].icon + ' ' + E.STATUS[k].name + '</span>'; }).join('') : '') +
      (b.buffs.domain > 0 ? '<span class="gold">Domain ' + b.buffs.domain + '</span>' : '') + (b.buffs.dodge ? '<span class="green">Phantom Step</span>' : '') +
      '<span class="surge-chip' + ((b.surge || 0) >= E.SURGE_MAX ? ' full' : '') + '"><span class="sc-l">Surge</span><span class="sc-b"><i style="width:' + sp + '%"></i></span>' + ((b.surge || 0) >= E.SURGE_MAX ? '<b>READY</b>' : '') + '</span></div></div>';
  }
  function spiritResults(list) {
    if (!list || !list.length) return '';
    return '<div class="sp-res' + (list.length > 1 ? ' grid' : '') + '">' + list.map(function (r) {
      var a = S.allies[r.id], need = E.allyXpNeeded(a.lvl), maxed = a.lvl >= E.MAX_ALLY_LVL;
      return '<div class="sp-row"><span class="sp-ic">' + spiritImg(r.id, E.allyFormA(r.id, a).art, 0.8) + '</span><div style="flex:1;min-width:0">' +
        '<div class="sp-n">' + esc(r.name) + ' <span class="muted">Lv ' + a.lvl + '</span>' + (r.canEvolve ? ' <b class="gold">READY TO EVOLVE</b>' : r.cap && a.lvl < E.MAX_ALLY_LVL ? ' <b class="gold">LV CAP \u00B7 XP SAVED</b>' : r.up ? ' <b class="green">LEVEL UP</b>' : '') + '</div>' +
        '<div class="bar sp"><i style="width:' + (maxed ? 100 : a.xp / need * 100) + '%"></i></div></div><span class="sp-x">+' + r.xp + ' XP</span></div>';
    }).join('') + '</div>';
  }
  function showEvolutions() {
    var list = S.pendingEvo || []; if (!list.length) return;
    S.pendingEvo = []; save();
    // v5.1: evolving is your choice now. Show which spirits are ready, and let them choose now or later.
    var ready = list.filter(function (e) { return e.ready && S.allies[e.id]; });
    if (ready.length) {
      var o = openModal('<div class="panel"><div class="ptitle">Ready to Evolve<small>Evolving is up to you. Mythos at their level cap save their experience until you decide.</small></div>' + ready.map(function (e) {
        var a = S.allies[e.id], F = E.allyFormA(e.id, a), opts = E.evolveOptions(S, e.id), open = opts ? opts.options.filter(function (x) { return x.ok; }).length : 0;
        return '<div class="row evo-ready">' + artImg(spiritArt(e.id, F.art), 54) + '<div style="flex:1;min-width:0"><b>' + esc(a.nick || F.name) + '</b> <span class="muted small">Lv ' + a.lvl + '</span><div class="small muted">' + open + ' of ' + (opts ? opts.options.length : 0) + ' forms open</div></div><button class="btn small gold" data-ev="' + e.id + '">Choose</button></div>';
      }).join('') + '<div class="btns"><button class="btn ghost block" data-x="later">Later</button></div></div>', { top: true });
      o.querySelector('[data-x=later]').onclick = function () { closeModal(o); };
      Array.prototype.forEach.call(o.querySelectorAll('[data-ev]'), function (b) { b.onclick = function () { closeModal(o); evoModal(b.getAttribute('data-ev')); }; });
    }
    list.filter(function (e) { return !e.ready; }).forEach(function (e) {
      sysMsg('Mythos', 'EVOLUTION', '<div class="evo"><div class="evo-from">' + spiritImg(e.id, e.form - 1, 2.2) + '</div><div class="evo-arrow">\u25B6</div>' +
        '<div class="evo-to f' + e.form + '">' + spiritImg(e.id, e.form, 2.6) + '</div></div>' +
        '<b>' + esc(e.prev) + '</b> has become<br><b class="gold" style="font-size:18px">' + esc(e.name) + '</b><br><br>' + esc(e.desc), 'evo');
    });
  }
  function resultHead(b) {
    var r = b.rewards || {};
    if (b.wild && r.wild) {
      var wv = r.wild;
      if (wv.kind === 'spirit') return '<div class="ptitle">' + (wv.caught ? 'Caught' : 'Wild Mythos Defeated') + '</div><div class="center trial-res">' + artImg(spiritArt(wv.id, wv.caught ? E.allyFormIdx(wv.lvl) : b.wild.form), 100, wv.caught ? 'joined' : 'left') +
        (wv.caught ? '<div class="gold big">' + esc(wv.name) + ' joins you!</div><div class="muted small">Lv ' + wv.lvl + '</div>' : '<div class="big">It fades back into the land.</div>') +
        (r.essence ? '<div class="ess small">+' + r.essence + ' ' + esc(E.allyDef(wv.id).name) + ' Essence</div>' : '') +
        (r.smithParts ? r.smithParts.map(function (g) { return '<div class="small gold">⚒ ' + esc(g.part) + ' for ' + esc(g.smith) + ' (' + g.have + '/' + g.need + ')' + (g.have >= g.need ? ' · ready to hand in' : '') + '</div>'; }).join('') : '') + '</div>';
      return '<div class="ptitle">Pack Scattered</div>' + (r.seal ? '<div class="center green small">Found a Binding Seal</div>' : '');
    }
    if (b.guild && r.guild) return r.guild.kind === 'trial' ? '<div class="ptitle">Rank Trial Passed</div><div class="center"><div class="gold big">' + esc(r.rankName) + '</div>' + (r.title ? '<div class="small">New title: ' + esc(r.title) + '</div>' : '') + '<div class="small muted">' + esc(r.line) + '</div>' + '</div>' : '<div class="ptitle">Guild Bounty Done</div><div class="center small">+' + r.merit + ' guild merit</div>';
    if (b.visitor) return '<div class="ptitle">Duel Won</div>';
    if (b.raid && r.raid) return '<div class="ptitle">Raid Boss Defeated</div><div class="center trial-res">' + artImg(spiritArt(b.raid.id, 2), 100, r.caught ? 'joined' : '') +
      (r.caught ? '<div class="gold big">' + esc(r.caught) + ' joins you!</div><div class="muted small">A mythic zodiac Mythos, caught at ' + Math.round(r.chance * 100) + '%.</div>'
        : r.owned ? '<div class="muted small">You already have it. +6 essence instead.</div>' : '<div class="muted small">It slipped away (' + Math.round(r.chance * 100) + '% chance). Your next win against it has a better chance.</div>') +
      '<div class="small">Damage this fight: ' + (r.dealt || 0).toLocaleString() + '</div></div>';
    if (b.weekly) return '<div class="ptitle">Weekly Boss Defeated</div>' + (r.title ? '<div class="center gold small">New title: ' + esc(r.title) + '</div>' : '') + '<div class="center small">+' + r.shards + ' Forge Shards \u00B7 +' + r.potion + ' potions</div>';
    if (b.tower) return '<div class="ptitle">Floor ' + b.tower + ' Cleared</div>' + (r.title ? '<div class="center gold small">New title: ' + esc(r.title) + '</div>' : '') + (r.item ? '<div class="loot">' + itemRowHtml(r.item, false) + '</div>' : '') + '<div class="center small muted">' + (E.towerInfo(S).triesLeft ? E.towerInfo(S).triesLeft + ' Spire tries left today' : 'No Spire tries left today') + '</div>';
    if (b.friendDuel) return '<div class="ptitle">Duel Won</div><div class="center small muted">' + (r.paid ? 'Duel rewards left today: ' + Math.max(0, E.DUEL_REWARDS - E.duelState(S).paid) : 'No more duel rewards today, but the win counts.') + '</div>';
    if (b.god) return '<div class="ptitle">The Heart of All Gates</div><div class="center small">' + esc(r.line || '') + '</div>';
    if (b.droom != null) return '<div class="ptitle">' + (b.dkind === 'elite' ? 'Elite Down' : 'Pack Scattered') + '</div>' + dunMiniProgress();
    if (b.dboss && r.dungeon) { var dd = r.dungeon; return '<div class="ptitle">' + (b.hard ? 'Hard Gate Cleared' : 'Gate Cleared') + '</div><div class="center small muted">' + 'Explored ' + dd.explored + '% \u00B7 ' + dd.picks + ' finds. On the way in: <span class="gold">\u25C6 ' + dd.cr + '</span> \u00B7 +' + dd.xp + ' XP' + (dd.potions ? ' \u00B7 +' + dd.potions + ' potion' + (dd.potions > 1 ? 's' : '') : '') + (dd.items.length ? ' \u00B7 ' + esc(dd.items.join(', ')) : '') + '</div>'; }
    if (b.rift) return '<div class="ptitle">Rift Sealed</div>';
    if (b.contract) return '<div class="ptitle">Contract Complete</div>' + (r.swiftDone ? '<div class="center green small">Swift bonus: double shards</div>' : '') + (r.firstBonus ? '<div class="center green small">First run today: +50% shards</div>' : '');
    return '<div class="ptitle">' + 'Gate Cleared' + '</div>';
  }
  function renderControls() {
    var b = ui.battle, p = S.player, h = '';
    if (b && b.opening && !anim.busy) openingSealTip(b);
    if (S.settings.autoBattle && !b.over && !b.catchHold && !b.autoOff) { h = autoPanel(); }
    else if (anim.busy) { h = '<div class="b-wait">Tap the battlefield to skip</div>'; }
    else if (b.over) {
      var res;
      if (b.won) {
        var it = b.rewards.item;
        res = resultHead(b) + '<div class="center">' + (b.rewards.shards ? '<span class="shard">\u2B22 +' + b.rewards.shards + ' Forge Shards</span> \u00B7 ' : '') + '<span class="gold">+' + b.rewards.cr + ' crystals</span>' + (b.rewards.xp || !b.tower ? ' \u00B7 +' + b.rewards.xp + ' XP' : '') +
          (b.rewards.potion ? ' \u00B7 +1 potion' : '') + (b.rewards.first ? '<br><small class="muted">' + (b.rewards.hard ? 'First Hard clear bonus x2' : 'First clear bonus x2') + '</small>' : '') + '</div>';
        if (it && b.rewards.sold) res += '<div class="center muted" style="margin-top:6px">Sold ' + esc(it.name) + ' for \u25C6 ' + b.rewards.sold + '.</div>';
        else if (it) res += '<div class="loot">' + itemRowHtml(it, false) + '</div><div class="btns"><button class="btn small" data-b="equiploot">Equip it</button>' +
          '<button class="btn small danger" data-b="sellloot">Sell \u00B7 \u25C6 ' + E.sellPrice(it) + '</button></div>';
        else if (b.rewards.bagFull) res += '<div class="center red" style="margin-top:6px">Your bag was full, so the loot was left behind.</div>';
      } else if (b.guild) {
        res = '<div class="ptitle">' + (b.guildTimeout ? 'Time Is Up' : b.fled ? 'Stepped Out' : 'Not Yet') + '</div><div class="center muted">' + (b.guild.kind === 'trial' ? esc(b.guild.who) + ' nods. "Train, then come back." Your merit is kept, so you can try the trial again.' : 'The bounty got away. The order stays on the board for today.') + '</div>';
      } else if (b.raid) {
        res = '<div class="ptitle">' + (b.raidTimeout ? 'Time Is Up' : b.fled ? 'Escaped' : 'Defeated') + '</div><div class="center">' +
          'You dealt <b class="gold">' + (b.raid.dealt || 0).toLocaleString() + '</b> damage. It counts toward this raid\u2019s rewards.' +
          '<br><small class="muted">Beat the boss inside ' + b.raid.turns + ' turns for a chance to catch it.</small></div>';
      } else {
        res = '<div class="ptitle" style="color:var(--red)">' + (b.fled ? 'Escaped' : 'Defeated') + '</div><div class="center muted">' +
          (b.fled ? (b.droom != null ? 'You get away and catch your breath in the dark.' : 'You left the Gate. The energy spent is gone.') : 'You were cast out of the Gate. Train, gear up, and return.') + '</div>';
      }
      res += spiritResults(b.spiritXp);
      h = '<div class="b-res' + (b.won ? ' won' : ' lost') + '"><div class="b-res-card">' + res + '<div class="btns" style="margin-top:8px"><button class="btn block' + (b.won ? ' gold' : '') + '" data-b="leave">Continue</button></div></div></div>';
    } else if (ui.bsub === 'skill') {
      h = '<div class="b-sub">' + E.classActiveSkills(S).map(function (k) {
        return '<button class="btn small" style="border-color:' + k.color + '" data-b="skill" data-v="' + k.id + '"' + (b.mp < k.mp ? ' disabled' : '') + '><span>' + esc(k.name) + ' <small class="muted">R' + k.rank + '</small></span><span>' + k.mp + ' MP</span></button>';
      }).join('') + E.SKILLS.filter(function (k) { return E._i.plv(S) >= k.lvl; }).map(function (k) {
        return '<button class="btn small" data-b="skill" data-v="' + k.id + '"' + (b.mp < k.mp ? ' disabled' : '') + '><span>' + esc(k.name) + '</span><span>' + k.mp + ' MP</span></button>';
      }).join('') + '<button class="btn ghost small" data-b="back"><span>Back</span><span></span></button></div>';
    } else if (ui.bsub === 'items') {
      var sts = E.playerStatuses(b);
      h = '<div class="b-sub"><button class="btn small" data-b="potion"' + (p.potions ? '' : ' disabled') + '><span>\u271A Potion \u00B7 45% HP, cures burn and poison</span><span>x' + p.potions + '</span></button>' +
        '<button class="btn small" data-b="tonic"' + ((p.tonics || 0) ? '' : ' disabled') + '><span>\u2697 Cleansing Tonic \u00B7 cures every status' + (sts.length ? ' (' + sts.map(function (k) { return E.STATUS[k].name; }).join(', ') + ')' : '') + '</span><span>x' + (p.tonics || 0) + '</span></button>' +
        '<button class="btn ghost small" data-b="back"><span>Back</span><span></span></button></div>';
    } else if (ui.bsub === 'orders') {
      var rows = [];
      b.allies.forEach(function (a, ai) {
        if (a.hp <= 0) return;
        E.spiritAbilities(a.id, a.lvl).forEach(function (ab) {
          var cd = (a.cd || {})[ab.i] || 0, queued = b.orders && b.orders[a.id] === ab.i;
          rows.push('<button class="btn small" data-b="order" data-v="' + ai + ':' + ab.i + '"' + (!ab.learned || cd > 0 ? ' disabled' : '') + '><span>' + esc(a.name) + ': ' + esc(ab.name) + (queued ? ' <small class="gold">ready</small>' : '') + '<br><small class="muted">' + esc(ab.desc) + '</small></span><span>' + (!ab.learned ? 'Lv ' + ab.at : cd > 0 ? cd + ' turns' : 'Ready') + '</span></button>');
        });
      });
      h = '<div class="b-sub">' + (rows.length ? rows.join('') : '<div class="muted center">No Mythos on the field.</div>') + '<div class="muted small center">Ordering takes no turn. The Mythos uses it on its next move.</div><button class="btn ghost small" data-b="back"><span>Back</span><span></span></button></div>';
    } else if (ui.bsub === 'summon') {
      // v5.6: only party Mythos, at most two on the field
      var pids = E.ensureParty(S).ids, onField = b.allies.filter(function (u) { return u.hp > 0; }).length, full = onField >= E.FIELD_MAX;
      var owned = pids.map(function (id) { return E.ALLIES.filter(function (a) { return a.id === id; })[0]; }).filter(Boolean);
      h = '<div class="b-sub"><div class="muted small center">' + (full ? 'Two Mythos are already on the field. One must fall before another can step in.' : 'Bring in a benched party Mythos.') + (b.freeSwap > 0 ? ' <span class="green">Kindred Call: next one is free.</span>' : '') + '</div>' + (owned.length ? owned.map(function (a) {
        var used = b.called.indexOf(a.id) >= 0, hurt = b.allyFrac && b.allyFrac[a.id] === 0;
        var fm = E.allyForm(a.id, S.allies[a.id].lvl);
        var bd = S.allies[a.id].bond || 0, cost = b.freeSwap > 0 ? 0 : a.call;
        return '<button class="btn small" data-b="summon" data-v="' + a.id + '"' + (used || hurt || full || b.mp < cost ? ' disabled' : '') + '><span>' + elBadge(a.el) + esc(fm.name) + ' (Lv ' + S.allies[a.id].lvl + ')' + (bd ? ' \u2665' + bd : '') + (used ? ' \u00B7 in this fight' : hurt ? ' \u00B7 needs rest' : '') + '</span><span>' + (cost ? cost + ' MP' : 'free') + '</span></button>';
      }).join('') : '<div class="muted center">No Mythos in your party yet.</div>') +
        '<button class="btn ghost small" data-b="back"><span>Back</span><span></span></button></div>';
    } else {
      var sfull = (b.surge || 0) >= E.SURGE_MAX;
      var we = E.catchTargets ? E.catchTargets(S, b)[0] : null;
      var sealRow = we ? '<div class="b-surge"><button class="btn block sealbtn" data-b="catch" data-v="' + b.enemies.indexOf(we) + '"' + ((p.seals || 0) ? '' : ' disabled') + '>' + curIco('seal', 'seal-ic') + ' Throw Binding Seal \u00B7 ' + Math.round(E.catchChance(S, b, we) * 100) + '% \u00B7 x' + (p.seals || 0) + '</button>' + ((p.lseals | 0) > 0 && E.lanternChance ? '<button class="btn block sealbtn lantern" data-b="lcatch" data-v="' + b.enemies.indexOf(we) + '">' + curIco('lseal', 'seal-ic') + ' Lantern Seal \u00B7 ' + Math.round(E.lanternChance(S, b, we) * 100) + '% \u00B7 x' + p.lseals + '</button>' : '') + '</div>' : '';
      if (b.catchHold && we) {
        h = '<div class="b-hold"><div class="b-hold-t">' + esc(we.name) + ' is worn down. Auto battle is waiting for you.</div>' + sealRow +
          '<div class="b-cmd2"><button class="cmd2" data-b="holdmanual">Keep fighting</button><button class="cmd2" data-b="holdauto">Let auto finish</button></div></div>';
        battleEl.querySelector('.b-ctrl').innerHTML = h; bindBattle(); return;
      }
      if (b.catchHold) b.catchHold = false;
      var fin = sfull && E.finisherAlly ? E.finisherAlly(S, b) : null, FNo = fin && (E.FINISHERS[fin.el] || E.FINISHERS.light);
      h = (sfull ? '<div class="b-surge' + (fin ? ' two' : '') + '">' + (fin ? '<button class="btn block finbtn" data-b="finisher" data-v="' + b.allies.indexOf(fin) + '" style="--fc:' + ((E.ELEMENTS[fin.el] || {}).color || '#ffd36a') + '">' + Art3.icon('hearts', '#fff', 18) + ' ' + esc(FNo.name) + '<small>with ' + esc(fin.name) + '</small></button>' : '') +
        '<button class="btn block surgebtn" data-b="surge">' + Art3.icon('star-swirl', '#fff', 18) + (fin ? ' SURGE' : ' ASCENDANT SURGE') + '</button></div>' : '') + sealRow +
        '<div class="b-cmd">' +
        '<button class="cmd main" data-b="attack">' + Art3.icon('broadsword', '#fff', 22) + '<span>Attack</span></button>' +
        '<button class="cmd" data-b="skills">' + Art3.icon('magic-swirl', '#d8b8ff', 20) + '<span>Skills</span></button>' +
        '<button class="cmd" data-b="' + (E.living(b.allies).length ? 'orders' : 'summons') + '">' + Art3.icon('wolf-head', '#9fe8ff', 20) + '<span>Mythos</span></button>' +
        '<button class="cmd" data-b="items">' + Art3.icon('health-potion', '#ff9aa8', 20) + '<span>Items</span></button></div>' +
        '<div class="b-cmd2"><button class="cmd2" data-b="guard">Guard</button><button class="cmd2" data-b="summons">Call Mythos</button><button class="cmd2 ghost" data-b="flee">Flee</button></div>';
    }
    battleEl.querySelector('.b-ctrl').innerHTML = h;
    bindBattle();
  }
  function bindBattle() {
    Array.prototype.forEach.call(battleEl.querySelectorAll('[data-b]'), function (el) {
      el.onclick = function (ev) { ev.stopPropagation(); battleAction(el.getAttribute('data-b'), el.getAttribute('data-v')); };
    });
  }

  // ----- animation helpers -----
  function spd() { return 1 / Math.max(1, Math.min(4, S.settings.battleSpeed || 2)); }

  // ----- auto battle -----
  var autoTimer = null;
  function autoPanel() {
    var st = S.settings;
    return '<div class="autop"><div class="ap-h"><span class="ap-dot"></span>AUTO BATTLE</div>' +
      '<div class="row ap-r"><div style="flex:1">Use skills</div><button class="toggle ' + (st.autoSkills ? 'on' : '') + '" data-b="autoskills"></button></div>' +
      '<div class="row ap-r"><div style="flex:1">Use potions when HP is low</div><button class="toggle ' + (st.autoPotions ? 'on' : '') + '" data-b="autopotions"></button></div>' +
      '<div class="row ap-r"><div style="flex:1">Call Mythos (costs MP)</div><button class="toggle ' + (st.autoCall ? 'on' : '') + '" data-b="autocall"></button></div>' +
      '<div class="row ap-r"><div style="flex:1">Pause when a Mythos can be caught</div><button class="toggle ' + (st.catchPause !== false ? 'on' : '') + '" data-b="catchpause"></button></div>' +
      '<div class="ap-why">' + esc(ui.autoWhy || 'Tactics: picks the best move for each turn of this fight.') + '</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn ghost" data-b="auto">Stop auto</button></div></div>';
  }
  function scheduleAuto() {
    clearTimeout(autoTimer);
    var b = ui.battle;
    if (!b || b.over || !S.settings.autoBattle || anim.busy || tutState || ui.cineHold || b.catchHold || b.autoOff) return;
    autoTimer = setTimeout(function () {
      var bb = ui.battle;
      if (!bb || bb.over || !S.settings.autoBattle || anim.busy || tutState || bb.catchHold || bb.autoOff) return;
      var a = autoPick(bb);
      if (!a) { renderControls(); return; }
      if (a.type === 'skill') battleAction('skill', a.skill, a.target);
      else if (a.type === 'summon') battleAction('summon', a.ally);
      else battleAction(a.type, null, a.target);
    }, 350 * spd());
  }
  /** Chooses the next move for auto battle (v3.5: tactical, see Engine.autoPlan). */
  function autoPick(b) {
    var st = S.settings, cls = [];
    try { cls = (E.classActiveSkills(S) || []).concat(E.personalEffSkills ? E.personalEffSkills(S) : []); } catch (e) { cls = []; }
    // v7.6.1: auto never throws a seal. When a Mythos you could catch is worn down, it pauses and asks you.
    var we = E.catchTargets ? E.catchTargets(S, b)[0] : null;
    if (we && st.catchPause !== false && !b.letAuto && (S.player.seals || 0) > 0 && we.hp / we.maxHp <= 0.3) {
      b.catchHold = true; sfx('tick');
      return null;
    }
    var a = E.autoPlan(S, b, { cls: cls, skills: !!st.autoSkills, potions: !!st.autoPotions, call: !!st.autoCall });
    ui.autoWhy = a.why ? autoName(a) + ': ' + a.why : '';
    if (we && we.spare && (a.type === 'attack' || a.type === 'skill' || a.type === 'surge')) ui.autoWhy = autoName(a) + ': wearing ' + we.name + ' down so you can catch it';
    var w = battleEl && battleEl.querySelector('.ap-why'); if (w) w.textContent = ui.autoWhy;
    return a;
  }
  function autoName(a) {
    if (a.type === 'summon') { var d = E.ALLIES.filter(function (x) { return x.id === a.ally; })[0]; return 'Call ' + (d ? d.name : 'spirit'); }
    if (a.type === 'skill') {
      var k = E.SKILLS.filter(function (x) { return x.id === a.skill; })[0];
      if (!k) { try { k = (E.classActiveSkills(S) || []).filter(function (x) { return x.id === a.skill; })[0]; } catch (e) { k = null; } }
      return k ? k.name : 'Skill';
    }
    return { attack: 'Attack', surge: 'Surge', finisher: 'Team finisher', potion: 'Potion', tonic: 'Tonic', guard: 'Guard' }[a.type] || a.type;
  }
  function wait(ms) {
    return new Promise(function (res) { if (anim.skip) return res(); setTimeout(res, ms * spd()); });
  }
  function center(el) {
    var r = el.querySelector('.spr').getBoundingClientRect(), s = stageEl.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height };
  }
  function animate(el, frames, ms, easing) {
    if (anim.skip || !el || !el.animate) return Promise.resolve();
    try { return el.animate(frames, { duration: ms * spd(), easing: easing || 'ease-out' }).finished.catch(function () { }); }
    catch (e) { return Promise.resolve(); }
  }
  function fxLayer() { return stageEl.querySelector('.fxl'); }
  function spawn(cls, x, y, html, life) {
    var d = document.createElement('div'); d.className = 'fx ' + cls;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    if (html) d.innerHTML = html;
    fxLayer().appendChild(d);
    setTimeout(function () { d.remove(); }, (life || 900) * spd() + 50);
    return d;
  }
  function floatTag(el, text, cls) {
    if (!el) return;
    var c = center(el);
    var d = spawn('tag ' + (cls || ''), c.x, c.y - c.h / 2 - 6, esc(text), 1100);
    if (!anim.skip && d.animate) d.animate([{ transform: 'translate(-50%,6px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .2 },
      { transform: 'translate(-50%,-22px)', opacity: 0 }], { duration: 1100 * spd(), easing: 'ease-out' });
  }
  function floatNum(el, text, cls) {
    if (!el) return;
    var c = center(el);
    var d = spawn('num ' + (cls || ''), c.x + (Math.random() * 20 - 10), c.y - c.h / 3, esc(text), 1000);
    if (!anim.skip && d.animate) d.animate([{ transform: 'translate(-50%,0) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.15)', opacity: 1, offset: .2 },
      { transform: 'translate(-50%,-46px) scale(1)', opacity: 0 }], { duration: 1000 * spd(), easing: 'ease-out' });
  }
  function setBar(el, hp, max) {
    if (!el) return;
    var i = el.querySelector('.bar > i'); if (i) i.style.width = Math.max(0, hp / max * 100) + '%';
    var bb = battleEl && battleEl.querySelector('.b-bossbar'), u = el.getAttribute && el.getAttribute('data-u');
    if (bb && u && u === 'E' + bb.getAttribute('data-bi')) { var bi = bb.querySelector('.bb-bar > i'); if (bi) bi.style.width = Math.max(0, hp / max * 100) + '%'; }
  }
  function flash(el, color) {
    if (!el) return Promise.resolve();
    return animate(el.querySelector('.spr'), [{ filter: 'brightness(1)' }, { filter: 'brightness(3) drop-shadow(0 0 6px ' + (color || '#fff') + ')' }, { filter: 'brightness(1)' }], 260);
  }
  function shake(el, mag) {
    mag = mag || 5;
    return animate(el, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + mag + 'px,' + (-mag / 2) + 'px)' }, { transform: 'translate(' + (-mag) + 'px,' + mag / 2 + 'px)' },
      { transform: 'translate(' + mag / 2 + 'px,0)' }, { transform: 'translate(0,0)' }], 260, 'linear');
  }
  function lunge(src, tgt, ms) {
    if (!src || !tgt) return Promise.resolve();
    var a = center(src), b = center(tgt);
    var dx = (b.x - a.x) * 0.6, dy = (b.y - a.y) * 0.5;
    return animate(src.querySelector('.spr'), [{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)', offset: .45 }, { transform: 'translate(0,0)' }], ms || 420, 'ease-in-out');
  }
  function projectile(src, tgt, cls, ms) {
    if (!src || !tgt || anim.skip) return Promise.resolve();
    var a = center(src), b = center(tgt);
    var d = spawn('proj ' + cls, a.x, a.y, '', ms + 100);
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    return animate(d, [{ transform: 'translate(-50%,-50%) rotate(' + ang + 'deg)' },
      { transform: 'translate(calc(-50% + ' + (b.x - a.x) + 'px), calc(-50% + ' + (b.y - a.y) + 'px)) rotate(' + ang + 'deg)' }], ms, 'ease-in');
  }
  function slash(tgt, kind, color) {
    if (!tgt || anim.skip) return;
    var c = center(tgt);
    var d = spawn('slash ' + (kind || ''), c.x, c.y, '', 400);
    if (color) { d.style.borderTopColor = color; d.style.filter = 'drop-shadow(0 0 12px ' + color + ')'; d.style.width = d.style.height = '120px'; }
    animate(d, [{ transform: 'translate(-50%,-50%) rotate(-35deg) scale(.4)', opacity: 1 }, { transform: 'translate(-50%,-50%) rotate(-35deg) scale(1.2)', opacity: 0 }], 380);
  }
  function burst(tgt, cls, n) {
    if (!tgt || anim.skip) return;
    var c = center(tgt);
    for (var i = 0; i < (n || 8); i++) {
      var d = spawn('spark ' + (cls || ''), c.x, c.y, '', 600);
      var ang = Math.random() * Math.PI * 2, r = 20 + Math.random() * 30;
      animate(d, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * r + 'px), calc(-50% + ' + Math.sin(ang) * r + 'px)) scale(.3)', opacity: 0 }], 520);
    }
  }
  // v7.9: the Binding Seal throw. The seal arcs from the hero to the Mythos, draws it in, drops and shakes,
  // then either locks with a golden glow (caught) or cracks open and the Mythos bursts back out (broke free).
  async function sealThrow(tgt, ok, chance) {
    if (anim.skip || !tgt) { if (tgt) floatTag(tgt, ok ? 'SEALED' : 'BROKE FREE', ok ? 'cure' : 'miss'); return; }
    var c = center(tgt), from = unitEls.P ? center(unitEls.P) : { x: 40, y: stageEl.clientHeight - 60 };
    var sz = Math.max(34, Math.min(54, c.w * 0.42)), gy = c.y + c.h * 0.1, spr = tgt.querySelector('.spr');
    var d = spawn('sealfly', from.x, from.y, '<img src="' + artUrl('ui/seal.webp') + '" alt="">', 6000);
    d.style.width = d.style.height = sz + 'px';
    var dx = c.x - from.x, dy = c.y - from.y, lift = Math.min(120, Math.abs(dx) * 0.45 + 50);
    function at(x, y, r, k) { return 'translate(calc(-50% + ' + x + 'px), calc(-50% + ' + y + 'px)) rotate(' + r + 'deg) scale(' + (k || 1) + ')'; }
    sfx('whoosh');
    await animate(d, [{ transform: at(0, 0, 0, .6), opacity: 0 }, { transform: at(dx * .5, dy * .5 - lift, 360, 1), opacity: 1, offset: .5 }, { transform: at(dx, dy, 720, 1), opacity: 1 }], 560, 'linear');
    d.style.transform = at(dx, dy, 0, 1);
    // the Mythos is drawn into the seal
    spawn('sealflash', c.x, c.y, '', 500); buzz(20); sfx('seal');
    if (spr) await animate(spr, [{ transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }, { transform: 'scale(.15) translateY(' + (c.h * .9) + 'px)', opacity: 0, filter: 'brightness(3)' }], 380, 'ease-in');
    if (spr) spr.style.opacity = '0';
    // drop to the ground
    await animate(d, [{ transform: at(dx, dy, 0, 1) }, { transform: at(dx, dy + (gy - c.y), 0, 1), offset: .7 }, { transform: at(dx, dy + (gy - c.y) - 8, 0, 1), offset: .85 }, { transform: at(dx, dy + (gy - c.y), 0, 1) }], 380, 'ease-in');
    var gyRel = dy + (gy - c.y); d.style.transform = at(dx, gyRel, 0, 1);
    var shakes = ok ? 3 : (chance >= 50 ? 2 : 1);
    for (var i = 0; i < shakes; i++) {
      await wait(260);
      sfx('tick');
      await animate(d, [{ transform: at(dx, gyRel, 0) }, { transform: at(dx - 4, gyRel, -22), offset: .3 }, { transform: at(dx + 4, gyRel, 18), offset: .7 }, { transform: at(dx, gyRel, 0) }], 360);
    }
    await wait(220);
    if (ok) {
      d.classList.add('locked'); sfx('catch'); buzz(80);
      var ring = spawn('sealring', c.x, gy, '', 900), flash = spawn('sealgold', c.x, gy, '', 700);
      animate(ring, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }], 800, 'ease-out');
      animate(flash, [{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .95 }, { transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0 }], 650, 'ease-out');
      for (var k = 0; k < 16; k++) { var ang = k / 16 * Math.PI * 2, rr = 38 + (k % 3) * 10, sp = spawn('spark gold', c.x, gy, '', 760); animate(sp, [{ transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(ang) * rr + 'px), calc(-50% + ' + Math.sin(ang) * rr + 'px)) scale(.3)', opacity: 0 }], 700); }
      floatTagAt2(c.x, gy - sz * 0.9, 'CAUGHT!', 'crit');
      await animate(d, [{ transform: at(dx, gyRel, 0, 1), filter: 'brightness(1)' }, { transform: at(dx, gyRel, 0, 1.3), filter: 'brightness(2) drop-shadow(0 0 14px #ffd36a)', offset: .35 }, { transform: at(dx, gyRel, 0, 1.08), filter: 'brightness(1.3) drop-shadow(0 0 8px #ffd36a)' }], 760);
      tgt.style.visibility = 'hidden';
      await wait(380); d.remove();
    } else {
      d.classList.add('cracked'); sfx('shatter'); buzz(50);
      await animate(d, [{ transform: at(dx, gyRel, 0, 1) }, { transform: at(dx - 3, gyRel, -8, 1.12) }, { transform: at(dx + 3, gyRel, 8, 1.12) }, { transform: at(dx, gyRel, 0, 1.15) }], 220);
      var fl = spawn('sealflash', c.x, gy, '', 500); burst(tgt, 'dark', 10);
      var im = artUrl('ui/seal.webp'), lx = from.x + dx, ly = from.y + gyRel;
      var L = spawn('sealfly half l', lx, ly, '<img src="' + im + '" alt="">', 1000), R = spawn('sealfly half r', lx, ly, '<img src="' + im + '" alt="">', 1000);
      L.style.width = L.style.height = R.style.width = R.style.height = sz + 'px'; d.remove();
      L.style.opacity = R.style.opacity = '0';
      animate(L, [{ transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 }, { transform: 'translate(calc(-50% - 22px), calc(-50% - 18px)) rotate(-40deg)', opacity: 1, offset: .55 }, { transform: 'translate(calc(-50% - 40px), calc(-50% + 6px)) rotate(-80deg)', opacity: 0 }], 760, 'ease-out');
      animate(R, [{ transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 }, { transform: 'translate(calc(-50% + 22px), calc(-50% - 18px)) rotate(40deg)', opacity: 1, offset: .55 }, { transform: 'translate(calc(-50% + 40px), calc(-50% + 6px)) rotate(80deg)', opacity: 0 }], 760, 'ease-out');
      if (spr) { spr.style.opacity = ''; await animate(spr, [{ transform: 'scale(.15) translateY(' + (c.h * .9) + 'px)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(1.15)', opacity: 1, filter: 'brightness(1.6)', offset: .7 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], 440, 'ease-out'); }
      floatTag(tgt, 'BROKE FREE', 'miss');
      await wait(420);
    }
  }
  function floatTagAt2(x, y, text, cls) {
    var d = spawn('tag ' + (cls || ''), x, y, esc(text), 1100);
    if (!anim.skip && d.animate) d.animate([{ transform: 'translate(-50%,6px)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-22px)', opacity: 0 }], { duration: 1100 * spd(), easing: 'ease-out' });
  }
  function banner(text, cls) {
    if (anim.skip) return Promise.resolve();
    var d = document.createElement('div'); d.className = 'bbanner ' + (cls || ''); d.textContent = text;
    stageEl.appendChild(d);
    return animate(d, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.4)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.95)' }], 900).then(function () { d.remove(); });
  }
  function aura(el, cls, ms) {
    if (!el || anim.skip) return;
    var d = document.createElement('div'); d.className = 'aura ' + cls;
    el.querySelector('.spr').appendChild(d);
    setTimeout(function () { d.remove(); }, (ms || 900) * spd());
  }
  function die(el) {
    if (!el) return Promise.resolve();
    if (!anim.skip) burst(el, 'dark', 12);
    return animate(el, [{ opacity: 1, transform: 'translateY(0)', filter: 'brightness(1)' }, { opacity: 0, transform: 'translateY(12px)', filter: 'brightness(4) grayscale(1)' }], 520)
      .then(function () { el.style.visibility = 'hidden'; });
  }

  var ALLY_FX = { wisp: 'fire', archer: 'arrow' };
  // v5.3: every skill and move has its own animated effect (movefx.js)
  var MFX = window.MoveFx ? window.MoveFx.make({ spawn: spawn, animate: animate, center: center, wait: wait, spd: spd, skipped: function () { return anim.skip; } }) : null;
  var pendFx = null;
  function moveKey(ev) {
    if (ev.src === 'P') return 'w-' + (ev.weapon || 'blade');
    var al = ui.battle && ui.battle.allies && ui.battle.allies[+String(ev.src).slice(1)];
    return 'm-' + (al ? al.id : ev.kind) + '-' + (ev.form | 0);
  }

  async function playFx(b, fx) {
    var d = b.d, hpNow = null;
    for (var i = 0; i < fx.length; i++) {
      var ev = fx[i];
      var src = unitEls[ev.src], tgt = unitEls[ev.tgt];
      if (ev.k === 'rage' && !anim.skip) { sfx('boss'); buzz([60, 40, 160]); }
      if (!anim.skip) { try { if (window.SFX) SFX.fx(ev); } catch (e) { } if (ev.k === 'atk' && ev.crit && ev.src === 'P') buzz(35); else if (ev.k === 'win') buzz(90); }
      if (ev.k === 'cast') {
        pendFx = MFX ? { key: ev.skill || ev.name, color: ev.color, src: ev.src || 'P', hits: 0 } : null;
        if (ev.src && ev.src !== 'P' && unitEls[ev.src]) aura(unitEls[ev.src], 'cast', 700); else
        aura(unitEls.P, 'cast', 700);
        banner(ev.name, 'skill');
        renderPlayerBars(hpNow === null ? undefined : hpNow, ev.mp);
        await wait(380);
      } else if (ev.k === 'atk') {
        var fromP = ev.src === 'P', fromA = ev.src.charAt(0) === 'A', toE = ev.tgt.charAt(0) === 'E';
        var pk = fromA ? ALLY_FX[ev.kind] : null;
        if (!fromP && !fromA) pendFx = null;
        if (MFX && pendFx && (fromP || fromA)) {
          var pf = MFX.profile(pendFx.key, ev.el, pendFx.color);
          if (!pendFx.hits && (pf.s === 'claw' || pf.s === 'arc')) lunge(src, tgt, 380);
          await MFX.play(pf, src, [tgt], pendFx.hits > 0); pendFx.hits++; pk = 'mfx';
        } else if (MFX && fromA && ev.kind !== 'assassin') {
          var pm = MFX.profile(moveKey(ev), ev.el);
          if (pm.s === 'claw' || pm.s === 'arc' || pm.s === 'ring' || pm.s === 'orbit') { lunge(src, tgt, 360); await wait(150); }
          await MFX.play(pm, src, [tgt], true); pk = 'mfx';
        } else if (pk) { await projectile(src, tgt, pk, 380); }
        else if (fromA && ev.kind === 'assassin') {
          await animate(src.querySelector('.spr'), [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], 300);
        } else {
          var lp = lunge(src, tgt, ev.kind === 'heavy' || ev.kind === 'rend' ? 520 : 400);
          await wait(ev.kind === 'heavy' || ev.kind === 'rend' ? 230 : 180);
          lp.then(function () { });
        }
        if (pk === 'mfx') { if (ev.crit) slash(tgt, 'crit'); }
        else if (fromP || fromA) slash(tgt, ev.kind === 'rend' ? 'rend' : ev.kind === 'fang' ? 'fang' : pk === 'fire' ? 'fire' : ev.crit ? 'crit' : '', ev.color);
        else slash(tgt, ev.kind === 'heavy' ? 'enemy heavy' : 'enemy');
        flash(tgt, toE ? '#fff' : '#ff5a72');
        shake(tgt.querySelector('.spr'), ev.crit || ev.kind === 'heavy' || ev.kind === 'rend' ? 8 : 4);
        if (ev.crit || ev.kind === 'heavy' || ev.kind === 'rend') { shake(stageEl, 6); burst(tgt, ev.kind === 'heavy' ? 'red' : 'gold', 10); }
        floatNum(tgt, (ev.crit ? 'CRIT ' : '') + ev.dmg, toE ? (ev.crit ? 'crit' : '') : 'hurt');
        if (ev.eff) floatTag(tgt, ev.eff === 'weak' ? 'WEAK!' : 'RESIST', ev.eff);
        if (ev.st) floatTag(tgt, E.STATUS[ev.st].icon + ' ' + E.STATUS[ev.st].name.toUpperCase(), 'st st-' + ev.st);
        if (ev.php !== undefined && ev.src === 'P') { hpNow = ev.php; renderPlayerBars(ev.php); setBar(unitEls.P, ev.php, d.maxHp); }
        if (ev.tgt === 'P') { hpNow = ev.hp; renderPlayerBars(ev.hp); setBar(tgt, ev.hp, d.maxHp); buzz(ev.kind === 'heavy' ? 60 : 25); }
        else if (toE) { var en = displayEnemies[+ev.tgt.slice(1)]; if (en) setBar(tgt, ev.hp, en.maxHp); }
        else { var al = b.allies[+ev.tgt.slice(1)]; if (al) setBar(tgt, ev.hp, al.maxHp); }
        await wait(ev.crit ? 420 : 320);
      } else if (ev.k === 'aoe') {
        if (ev.surge) { banner(ev.finisher ? ev.finisher.toUpperCase() : 'ASCENDANT SURGE', 'skill'); aura(unitEls.P, 'cast', 900); if (ev.ally && unitEls[ev.ally]) { aura(unitEls[ev.ally], 'cast', 900); animate(unitEls[ev.ally].querySelector('.spr'), [{ transform: 'translateX(0)' }, { transform: 'translateX(26px) scale(1.06)' }, { transform: 'translateX(0)' }], 520); } shake(stageEl, ev.finisher ? 12 : 8); await wait(ev.finisher ? 520 : 350); }
        if (ev.php !== undefined) { hpNow = ev.php; renderPlayerBars(ev.php); }
        var srcEl = src;
        if (srcEl) animate(srcEl.querySelector('.spr'), [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], 400);
        var mtg = (ev.hits || []).map(function (h) { return unitEls[h.tgt]; }).filter(Boolean);
        if (MFX && !anim.skip && (pendFx || (ev.src && ev.src.charAt(0) === 'A'))) {
          var pa = pendFx ? MFX.profile(pendFx.key, ev.el || ev.kind, pendFx.color) : MFX.profile(moveKey(ev) + '-aoe', ev.kind);
          if (pendFx) pendFx.hits++;
          await MFX.play(pa, srcEl, mtg, false);
        } else {
        if (!anim.skip) { var wave = spawn('firewave', 0, 0, '', 700); animate(wave, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: .9, transform: 'scaleX(1)', offset: .5 }, { opacity: 0, transform: 'scaleX(1)' }], 650); }
        await wait(300);
        }
        ev.hits.forEach(function (h) {
          var t = unitEls[h.tgt]; var en = displayEnemies[+h.tgt.slice(1)];
          var ac = ev.color || ({ storm: '#ffe14a', frost: '#7fe8ff', shadow: '#b07cff', light: '#fff1a6' }[ev.kind]) || '#ff9a4a';
          flash(t, ac); if (ev.color) slash(t, '', ev.color); floatNum(t, (h.crit ? 'CRIT ' : '') + h.dmg, ev.color ? (h.crit ? 'crit' : '') : 'fire'); if (en) setBar(t, h.hp, en.maxHp);
          if (h.eff) floatTag(t, h.eff === 'weak' ? 'WEAK!' : 'RESIST', h.eff);
          if (h.st) floatTag(t, E.STATUS[h.st].icon + ' ' + E.STATUS[h.st].name.toUpperCase(), 'st st-' + h.st);
        });
        await wait(420);
      } else if (ev.k === 'miss') {
        var lpm = lunge(src, tgt, 380);
        await wait(170);
        if (tgt) animate(tgt.querySelector('.spr'), [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-18px)', opacity: ev.kind === 'step' ? .2 : 1 }, { transform: 'translateX(0)', opacity: 1 }], 320);
        floatNum(tgt, ev.kind === 'step' ? 'PHANTOM' : 'MISS', 'miss');
        await lpm; await wait(120);
      } else if (ev.k === 'buff') {
        if (MFX && pendFx && !anim.skip) {
          var pb = MFX.profile(pendFx.key, null, pendFx.color);
          if (ev.kind === 'dread') Object.keys(unitEls).forEach(function (k) { if (k.charAt(0) === 'E') MFX.buff(pb, unitEls[k]); });
          else MFX.buff(pb, unitEls[ev.tgt && unitEls[ev.tgt] ? ev.tgt : 'P']);
        }
        if (ev.kind === 'dread') {
          Object.keys(unitEls).forEach(function (k) { if (k.charAt(0) === 'E') aura(unitEls[k], 'dread', 1000); });
        } else aura(unitEls.P, ev.kind, ev.kind === 'guard' ? 900 : 1100);
        if (ev.kind === 'step' && !anim.skip) animate(unitEls.P.querySelector('.spr'), [{ opacity: 1 }, { opacity: .25 }, { opacity: .6 }], 600);
        if (ev.mp !== undefined) renderPlayerBars(hpNow === null ? undefined : hpNow, ev.mp);
        await wait(520);
      } else if (ev.k === 'heal' && ev.tgt && ev.tgt !== 'P') {
        var ru = unitEls[ev.tgt], ra = ui.battle.allies[+ev.tgt.slice(1)];
        if (ru) { aura(ru, 'heal', 900); burst(ru, 'gold', 14); floatNum(ru, 'REBORN', 'heal'); setBar(ru, ev.hp, ra ? ra.maxHp : ev.hp); }
        banner(((ra && ra.name) || 'MYTHOS').toUpperCase() + ' RISES AGAIN', 'summon');
        await wait(700);
      } else if (ev.k === 'heal') {
        if (MFX && !anim.skip && (pendFx || (ev.src && ev.src.charAt(0) === 'A'))) { var ph = MFX.profile(pendFx ? pendFx.key : moveKey(ev) + '-heal', 'light', pendFx && pendFx.color); ph.buff = 'heal'; MFX.buff(ph, unitEls.P); }
        aura(unitEls.P, 'heal', 900); burst(unitEls.P, 'green', 10);
        floatNum(unitEls.P, '+' + ev.amt, 'heal');
        hpNow = ev.hp; setBar(unitEls.P, ev.hp, d.maxHp); renderPlayerBars(ev.hp, ev.mp);
        await wait(600);
      } else if (ev.k === 'summon') {
        if (ev.mp !== undefined) renderPlayerBars(hpNow === null ? undefined : hpNow, ev.mp);
        var idx = +ev.tgt.slice(1), tmp = document.createElement('div');
        var onF = Object.keys(unitEls).filter(function (k) { return k.charAt(0) === 'A' && k !== ev.tgt; }).length;
        var Ls = battleLayout(b, (b.enemies || []).filter(function (e) { return e.hp > 0; }).length, false, onF + 1);
        tmp.innerHTML = allyUnitHtml(ev.tgt, { id: ev.ally.id, form: ev.ally.form, name: ev.ally.name, hp: ev.ally.hp, maxHp: ev.ally.maxHp, el: (E.allyDef(ev.ally.id) || {}).el }, Ls.A[Math.min(onF, Ls.A.length - 1)]);
        var uel = tmp.firstChild; stageEl.insertBefore(uel, fxLayer()); unitEls[ev.tgt] = uel;
        if (!anim.skip) {
          var circ = document.createElement('div'); circ.className = 'sumcircle'; uel.appendChild(circ);
          setTimeout(function () { circ.remove(); }, 1200 * spd());
          banner('RISE, ' + ev.ally.name.toUpperCase(), 'summon');
          unitCry(ev.ally);
          await animate(uel.querySelector('.spr'), [{ opacity: 0, transform: 'translateY(30px) scale(.6)', filter: 'brightness(4)' }, { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'brightness(1)' }], 700);
        }
        await wait(250);
      } else if (ev.k === 'burn') {
        burst(tgt, ev.kind === 'poison' ? 'green' : 'fire', 6); floatNum(tgt, ev.dmg, ev.kind === 'poison' ? 'poison' : 'fire');
        if (ev.tgt === 'P') { hpNow = ev.hp; setBar(tgt, ev.hp, d.maxHp); renderPlayerBars(ev.hp); }
        else { var enb = displayEnemies[+ev.tgt.slice(1)]; if (enb) setBar(tgt, ev.hp, enb.maxHp); }
        await wait(300);
      } else if (ev.k === 'cleanse') {
        aura(unitEls.P, 'heal', 800); burst(unitEls.P, 'gold', 8);
        floatTag(unitEls.P, ev.cured && ev.cured.length ? 'CURED' : 'CLEAN', 'cure');
        await wait(450);
      } else if (ev.k === 'die') {
        await die(tgt);
        if (ev.tgt !== 'P') delete unitEls[ev.tgt];
      } else if (ev.k === 'wave') {
        await wait(200);
        displayEnemies = ev.enemies;
        ui.target = 0;
        var keepAllies = b.allies;
        buildStage({ gate: b.gate, allies: keepAllies, hp: ev.hp, d: d }, ev.enemies);
        renderPlayerBars(ev.hp, ev.mp);
        Object.keys(unitEls).forEach(function (k) {
          if (k.charAt(0) === 'E') animate(unitEls[k].querySelector('.spr'), [{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'translateX(0)' }], 500);
        });
        await banner(ev.boss ? 'BOSS: ' + ev.enemies[0].name.toUpperCase() : 'WAVE ' + (ev.wave + 1), ev.boss ? 'boss' : '');
      } else if (ev.k === 'break') {
        if (tgt) { aura(tgt, 'dread', 900); floatTag(tgt, 'BREAK!', 'crit'); animate(tgt, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], 260); }
        buzz(60); await wait(520);
      } else if (ev.k === 'phase') {
        if (tgt) { aura(tgt, 'dread', 1200); animate(tgt, [{ filter: 'brightness(1)' }, { filter: 'brightness(2.2) saturate(1.6)' }, { filter: 'brightness(1)' }], 900); }
        moodMusic(); buzz(120);
        await banner((ev.name || 'THE BOSS').toUpperCase() + ' CHANGES', 'boss');
      } else if (ev.k === 'eguard') {
        if (tgt) { aura(tgt, 'guard', 700); floatTag(tgt, 'GUARD', 'cure'); }
        await wait(380);
      } else if (ev.k === 'seal') {
        if (tgt) await sealThrow(tgt, ev.ok, ev.chance);
        else await wait(ev.ok ? 700 : 520);
      } else if (ev.k === 'win') {
        await banner(b.caughtId ? 'CAUGHT!' : b.wild ? 'VICTORY' : b.visitor ? 'DUEL WON' : b.rift ? 'RIFT SEALED' : b.contract ? 'CONTRACT COMPLETE' : 'GATE CLEARED', 'win');
      } else if (ev.k === 'lose') {
        await banner('DEFEATED', 'lose');
      } else if (ev.k === 'flee') {
        if (ev.ok) await animate(unitEls.P.querySelector('.spr'), [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-80px)', opacity: 0 }], 450);
        else { floatNum(unitEls.P, 'NO ESCAPE', 'miss'); await wait(400); }
      } else if (ev.k === 'stunned') {
        floatNum(tgt, 'STUNNED', 'miss');
        if (tgt) animate(tgt.querySelector('.spr'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], 400);
        await wait(380);
      } else if (ev.k === 'regen') {
        renderPlayerBars(hpNow === null ? undefined : hpNow, ev.mp);
      }
    }
  }
  var displayEnemies = [];

  async function battleAction(k, v, tgtOverride) {
    var b = ui.battle; if (!b) return;
    if (k === 'speed') {
      S.settings.battleSpeed = ((S.settings.battleSpeed || 2) % 4) + 1; save();
      battleEl.querySelector('.spd').textContent = S.settings.battleSpeed + 'x'; return;
    }
    if (k === 'auto') {
      S.settings.autoBattle = !S.settings.autoBattle;
      if (S.settings.autoBattle && !S.settings.autoTactics) { S.settings.autoTactics = 1; S.settings.autoSkills = true; S.settings.autoCall = true; } // v3.5: tactics on by default once
      save();
      var ab = battleEl.querySelector('.spd.auto'); if (ab) ab.classList.toggle('on', !!S.settings.autoBattle);
      ui.bsub = null; renderControls(); scheduleAuto(); return;
    }
    if (k === 'autoskills') { S.settings.autoSkills = !S.settings.autoSkills; save(); renderControls(); return; }
    if (k === 'autopotions') { S.settings.autoPotions = !S.settings.autoPotions; save(); renderControls(); return; }
    if (k === 'catchpause') { S.settings.catchPause = S.settings.catchPause === false; save(); renderControls(); return; }
    // the catch pause: throw a seal, fight on by hand, or let auto finish the fight
    if (k === 'holdmanual') { b.catchHold = false; b.autoOff = true; renderControls(); return; }
    if (k === 'holdauto') { b.catchHold = false; b.letAuto = true; if (E.hooks.spareSync) E.hooks.spareSync(S, b); renderControls(); scheduleAuto(); return; }
    if (k === 'autocall') { S.settings.autoCall = !S.settings.autoCall; save(); renderControls(); return; }
    if (anim.busy) return;
    if (k === 'leave') {
      var evs = (b.rewards && b.rewards.events) || [];
      var inDun = b.droom != null || b.dboss, af = inDun ? E.dungeonAfterBattle(S, b) : null;
      if (b.friendDuel && !b.won) E.friendDuelLost(S, b);
      ui.battle = null; renderBattle(); save(); render();
      if (b.opening) { openingAfter(b); return; }
      if (S.dungeon) openDungeon();
      var tw = b.rewards && b.rewards.twist;
      if (tw) sysMsg('[ ' + (tw.kind === 'hollow' ? 'Hollow Depth' : 'Crimson Seal') + ' ]', tw.kind === 'hollow' ? 'THE WARDEN FALLS' : 'THE SEAL BREAKS',
        '<span class="gold">+' + tw.cr + ' crystals</span> \u00B7 +' + tw.xp + ' XP \u00B7 <span class="shard">\u2B22 ' + tw.shards + '</span>' + (tw.item ? '<div class="loot">' + itemRowHtml(tw.item, false) + '</div>' : '') + (tw.title ? '<br>New title: <b>' + esc(tw.title) + '</b>' : ''), 'lvl');
      if (b.rewards && b.rewards.hollowFound) { var hr = b.rewards.hollowFound.rule; sfx('gate'); buzz([80, 60, 160]); sysMsg('Warning', 'THE FLOOR CRACKS OPEN', 'Under the boss room, broken stairs lead down into a Hollow Depth: a second, harder dungeon. Your HP carries over.<br><br><b>' + esc(hr.name) + ':</b> ' + esc(hr.text) + '<br><br><span class="muted small">You can go down for much bigger rewards, or leave now and keep everything.</span>', 'crimson'); }
      else if (af && af.lost) toast('The Gate cast you out after ' + af.rooms + ' room' + (af.rooms === 1 ? '' : 's') + '. You keep what you found.');
      handleEvents(evs); showEvolutions(); checkProgress(); if (!evs.length && ui.pendingCheck) onFocus(); return;
    }
    if (k === 'sellloot') {
      var li = b.rewards && b.rewards.item;
      if (li && E.itemByUid(S, li.uid)) {
        confirmBox('Sell ' + li.name + ' for ' + E.sellPrice(li) + ' crystals?', 'Sell', function () {
          var sv = E.sellItem(S, li.uid); if (sv) { b.rewards.sold = sv; save(); renderControls(); toast('Sold for \u25C6 ' + sv); }
        });
      }
      return;
    }
    if (k === 'equiploot') {
      if (b.rewards && b.rewards.item && E.equipItem(S, b.rewards.item.uid)) { save(); toast('Equipped ' + b.rewards.item.name); b.rewards.equipped = true; }
      var btn = battleEl.querySelector('[data-b=equiploot]'); if (btn) { btn.disabled = true; btn.textContent = 'Equipped'; }
      return;
    }
    if (k === 'skills') { ui.bsub = 'skill'; renderControls(); return; }
    if (k === 'summons') { ui.bsub = 'summon'; renderControls(); return; }
    if (k === 'orders') { ui.bsub = 'orders'; renderControls(); return; }
    if (k === 'items') { ui.bsub = 'items'; renderControls(); return; }
    if (k === 'back') { ui.bsub = null; renderControls(); return; }
    var tg = tgtOverride !== undefined && tgtOverride >= 0 ? tgtOverride : ui.target;
    if (tgtOverride !== undefined && tgtOverride >= 0) ui.target = tgtOverride;
    var act = { type: k, target: tg };
    if (k === 'skill') act = { type: 'skill', skill: v, target: tg };
    if ((k === 'attack' || (k === 'skill' && skillHits(v))) && !S.settings.autoBattle && S.settings.timed !== false && !b.over) {
      ui.bsub = null; anim.busy = true; renderControls();
      act.timing = await strikeRing(tg);
      anim.busy = false;
      if (ui.battle !== b) return;
    }
    if (k === 'catch' && v != null && v !== '') act.target = +v;
    if (k === 'lcatch') { act = { type: 'catch', lantern: true }; if (v != null && v !== '') act.target = +v; k = 'catch'; }
    if (k === 'summon') act = { type: 'summon', ally: v };
    if (k === 'finisher') act = { type: 'finisher', ally: +v, target: tg };
    if (k === 'order') { var ov = String(v).split(':'); act = { type: 'order', ally: +ov[0], ability: +ov[1] }; }
    displayEnemies = b.enemies.map(function (e) { return { name: e.name, maxHp: e.maxHp, hp: e.hp }; });
    var logBefore = b.log.length;
    E.act(S, b, act);
    ui.bsub = null;
    save();
    renderHeader();
    if (!b.fx || !b.fx.length) {
      renderLog(); renderControls(); if (b.log.length > logBefore) toast(b.log[b.log.length - 1]);
      if (S.settings.autoBattle) { S.settings.autoBattle = false; save(); renderBattle(); toast('Auto battle stopped'); }
      return;
    }
    anim.busy = true; anim.skip = false;
    renderControls();
    if (k === 'attack' || k === 'skill' || k === 'summon') buzz(20);
    var lg = battleEl.querySelector('#blog');
    // v7.9: for a seal throw the result waits until the throw plays out
    var held = k === 'catch' ? b.log.slice(logBefore) : null;
    (held ? ['You throw a Binding Seal\u2026'] : b.log.slice(logBefore)).forEach(function (l) { var d = document.createElement('div'); d.className = 'new'; d.textContent = l; lg.appendChild(d); });
    lg.scrollTop = lg.scrollHeight;
    try { await playFx(b, b.fx); } catch (e) { try { console.warn('battle fx', e && e.message); } catch (e2) { } }
    anim.busy = false; anim.skip = false;
    if (ui.battle === b) { renderBattle(); scheduleAuto(); }
  }

  // v7.5 timed strike. The ring closes on the target in about a second; a tap when it meets the gold mark is perfect.
  function skillHits(id) {
    var k = E.SKILLS.filter(function (x) { return x.id === id; })[0];
    if (!k) { try { k = (E.classActiveSkills(S) || []).filter(function (x) { return x.id === id; })[0]; } catch (e) { k = null; } }
    if (!k) return false;
    return !/heal|guard|shield|ward|cleanse|step|stance|focus|roar|aura|bless|mend/i.test((k.name || '') + ' ' + (k.kind || '') + ' ' + (k.type || ''));
  }
  function strikeRing(tg) {
    return new Promise(function (res) {
      var box = battleEl && battleEl.querySelector('.b-strike'), u = unitEls['E' + tg] || unitEls.E0;
      if (!box || !u) return res('good');
      var c = center(u), D = 1000, t0 = performance.now(), done = false;
      box.innerHTML = '<div class="sr" style="left:' + c.x + 'px;top:' + c.y + 'px"><i class="sr-mark"></i><i class="sr-ring"></i></div><div class="sr-tip">Tap when the ring meets the mark</div>';
      box.classList.add('on');
      var ring = box.querySelector('.sr-ring');
      function frame(now) {
        if (done) return;
        var f = Math.min(1.25, (now - t0) / D), s = 2.6 - 1.6 * f;
        ring.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.6, s) + ')';
        if (f >= 1.25) return end(null);
        requestAnimationFrame(frame);
      }
      function end(at) {
        if (done) return; done = true;
        var f = at == null ? 9 : (at - t0) / D, off = Math.abs(f - 1), q = off <= 0.09 ? 'perfect' : off <= 0.22 ? 'good' : 'miss';
        box.onpointerdown = null;
        box.innerHTML = '<div class="sr-res q-' + q + '" style="left:' + c.x + 'px;top:' + c.y + 'px">' + (q === 'perfect' ? 'PERFECT!' : q === 'good' ? 'Good' : '') + '</div>';
        sfx(q === 'perfect' ? 'perfect' : q === 'good' ? 'good' : 'tick'); if (q === 'perfect') buzz(25);
        setTimeout(function () { box.classList.remove('on'); box.innerHTML = ''; res(q === 'perfect' ? 'perfect' : 'good'); }, q === 'miss' ? 60 : 260);
      }
      box.onpointerdown = function (ev) { ev.preventDefault(); ev.stopPropagation(); end(performance.now()); };
      requestAnimationFrame(frame);
    });
  }

  // ---------- GEAR ----------
  function rarColor(r) { return Sprites.RARITY_COLOR[r] || '#c9d6e8'; }
  function itemIconHtml(it, size) {
    var ic = Sprites.itemIcon(it);
    return '<span class="iicon" style="border-color:' + rarColor(it.rarity) + ';box-shadow:0 0 8px ' + rarColor(it.rarity) + '66"><img class="pix" src="' + ic.url + '" style="width:' + (size || 36) + 'px;height:' + (size || 36) + 'px"></span>';
  }
  function mainStat(it) { var m = E.plusMult(it); return it.slot === 'weapon' ? 'ATK +' + Math.round(it.atk * m) : 'DEF +' + Math.round(it.def * m) + ' \u00B7 HP +' + Math.round(it.hp * m); }
  function compareText(it) {
    var cur = E.equipped(S, it.slot);
    if (!cur || cur.uid === it.uid) return '';
    var d = it.slot === 'weapon' ? Math.round(it.atk * E.plusMult(it) - cur.atk * E.plusMult(cur)) : Math.round(it.def * E.plusMult(it) - cur.def * E.plusMult(cur));
    if (!d) return '<span class="muted">same ' + (it.slot === 'weapon' ? 'ATK' : 'DEF') + '</span>';
    return '<span class="' + (d > 0 ? 'green' : 'red') + '">' + (d > 0 ? '\u25B2 +' : '\u25BC ') + d + ' ' + (it.slot === 'weapon' ? 'ATK' : 'DEF') + '</span>';
  }
  function itemRowHtml(it, clickable, extra) {
    var r = E.rarityById(it.rarity);
    var eq = S.equip[it.slot] === it.uid;
    var sel = ui.sellMode && clickable && ui.sellSel && ui.sellSel[it.uid];
    var pick = ui.sellMode && clickable && !eq && !it.locked;
    if (ui.sellMode && clickable) extra = pick ? '<span class="sellbox' + (sel ? ' on' : '') + '">' + (sel ? '\u2713' : '') + '</span>' : '<span class="muted small">' + (eq ? 'worn' : 'locked') + '</span>';
    return '<div class="item' + (eq ? ' eq' : '') + (sel ? ' selected' : '') + '"' + (clickable ? ' data-act="' + (ui.sellMode ? (pick ? 'sellpick' : 'noop') : 'item') + '" data-arg="' + it.uid + '"' : '') + '>' + itemIconHtml(it) +
      '<div class="iinfo"><div class="iname" style="color:' + r.color + '">' + (it.locked ? '\uD83D\uDD12 ' : '') + (it.unique ? '\u2605 ' : '') + esc(it.name) + (it.plus ? ' <b class="plus-n">+' + it.plus + '</b>' : '') + (it.el ? ' ' + elBadge(it.el) : '') + (it.res ? ' <span class="muted small">' + E.ELEMENTS[it.res.el].icon + ' res</span>' : '') + '</div>' +
      '<div class="imeta">' + E.tierName(it.tier) + ' ' + r.name + ' ' + esc((it.slot === 'weapon' ? E.WEAPON_TYPES : E.ARMOR_TYPES)[it.type].name) + (it.ilv ? ' \u00B7 Lv ' + it.ilv : '') + (it.ench ? ' \u00B7 <span class="gold">\u2726 ' + esc(it.ench.name) + '</span>' : '') + (eq ? ' \u00B7 <b class="gold">EQUIPPED</b>' : '') + '</div>' +
      '<div class="imeta">' + mainStat(it) + ' ' + compareText(it) + '</div></div>' + (extra || '') + '</div>';
  }
  VIEWS.gear = function () {
    var w = E.equipped(S, 'weapon'), a = E.equipped(S, 'armor'), d = E.derived(S);
    var h = '<div class="view-title">Equipment</div>';
    h += '<div class="panel row" style="justify-content:space-between"><span><b class="shard">\u2B22 ' + (S.player.shards || 0) + '</b> Forge Shards</span><span class="muted small">Tap an item to upgrade it</span></div>';
    h += '<div class="panel"><div class="gear-top"><div class="hero-show">' + spriteImg(heroSprite(), 4) + '</div><div style="flex:1;min-width:0">' +
      '<div class="slot-l">Weapon</div>' + (w ? itemRowHtml(w, true) : '<div class="muted">Empty</div>') +
      '<div class="slot-l">Armor</div>' + (a ? itemRowHtml(a, true) : '<div class="muted">Empty</div>') + '</div></div>' +
      '<div class="muted center" style="margin-top:8px">Attack ' + Math.round(d.atk) + ' \u00B7 Defense ' + Math.round(d.def) + ' \u00B7 HP ' + d.maxHp + ' \u00B7 Crit ' + d.crit.toFixed(1) + '%</div></div>';
    var bag = S.inventory.slice().sort(function (x, y) {
      var ex = S.equip[x.slot] === x.uid ? 1 : 0, ey = S.equip[y.slot] === y.uid ? 1 : 0;
      if (ex !== ey) return ey - ex;
      var t = E.RANKS.indexOf(y.tier) - E.RANKS.indexOf(x.tier); if (t) return t;
      return E.RARITIES.map(function (r) { return r.id; }).indexOf(y.rarity) - E.RARITIES.map(function (r) { return r.id; }).indexOf(x.rarity);
    });
    var weak = E.weakerItems(S), weakV = weak.reduce(function (t, it) { return t + E.sellPrice(it); }, 0);
    if (ui.sellMode) {
      var picked = Object.keys(ui.sellSel || {}).filter(function (u) { return ui.sellSel[u] && E.itemByUid(S, u); });
      var pv = picked.reduce(function (t, u) { return t + E.sellPrice(E.itemByUid(S, u)); }, 0);
      h += '<div class="panel sellbar"><div class="row"><div style="flex:1"><b>' + picked.length + '</b> selected \u00B7 <b class="gold">\u25C6 ' + pv + '</b></div>' +
        '<button class="btn small ghost" data-act="sellweak">Pick weaker</button></div>' +
        '<div class="btns" style="margin-top:8px"><button class="btn ghost" data-act="sellcancel">Cancel</button><button class="btn danger" data-act="sellgo"' + (picked.length ? '' : ' disabled') + '>Sell ' + picked.length + '</button></div></div>';
    }
    h += '<div class="panel"><div class="ptitle">Bag<small>' + S.inventory.length + ' / ' + E.MAX_INV + ' \u00B7 ' + (ui.sellMode ? 'tap items to pick them' : 'tap an item to equip, lock or sell') + '</small></div>' +
      (ui.sellMode ? '' : '<div class="btns" style="margin-bottom:10px"><button class="btn small ghost" data-act="sellmode">Select to sell</button>' +
        (weak.length ? '<button class="btn small danger" data-act="sellweakall">Sell ' + weak.length + ' weaker \u00B7 \u25C6 ' + weakV + '</button>' : '') + '</div>') +
      bag.map(function (it) { return itemRowHtml(it, true); }).join('') +
      (ui.sellMode ? '' : '<div class="muted center small" style="margin-top:6px">Locked \uD83D\uDD12 items are never sold in bulk.</div>') + '</div>';
    h += '<div class="panel row"><div style="flex:1"><b>Armory and smiths</b><div class="muted small">The Armory is in Hunt \u203A Shop. Every town has a smith too: their own stock, cheaper upgrades, Masterwork past +' + E.MAX_PLUS + ' and enchanting.</div></div><button class="btn small gold" data-act="goarmory">Armory</button></div>';
    return h;
  };
  ACTIONS.goarmory = function () { ui.sview = 'armory'; ui.hview = 'shop'; ui.tab = 'hunt'; render(); $('#main').scrollTop = 0; };
  function armoryView() {
    var stock = E.shopStock(S), ri = E.restockInfo(S); save();
    var h = '<div class="panel"><div class="ptitle">Armory<small>You have \u25C6 ' + S.player.crystals + ' \u00B7 new stock in ' + fmtLeftShort(ri.refreshAt - Date.now()) + '</small></div>' +
      stock.map(function (it) {
        var tag = it.featured ? '<div class="small gold">\u2605 Featured: always Epic or better</div>' : it.stretch ? '<div class="small" style="color:#7fd4ff">\u25B2 A tier above your level</div>' : '';
        return (tag ? '<div style="margin:6px 0 -4px">' + tag + '</div>' : '') + itemRowHtml(it, false, it.sold ? '<span class="muted">SOLD</span>' : '<button class="btn small gold" data-act="buy" data-arg="' + it.uid + '"' + (S.player.crystals < it.price ? ' disabled' : '') + '>Buy<br>\u25C6 ' + it.price + '</button>');
      }).join('') +
      '<div class="row" style="margin-top:10px"><div style="flex:1"><b>Restock now</b><div class="muted small">' + (ri.left ? ri.left + ' of 2 left today' : 'Next in ' + fmtLeftShort(ri.nextAt - Date.now())) + '</div></div>' +
      '<button class="btn small" data-act="restock"' + (!ri.left || S.player.crystals < ri.price ? ' disabled' : '') + '>\u25C6 ' + ri.price + '</button></div>' +
      '<div class="muted center small" style="margin-top:8px">New stock every 12 hours. Gear also drops from Gates, crates and 7-day streaks. Selling gives back 30% of its price plus part of what you spent upgrading it.</div></div>';
    return h;
  }
  // v7.8.3: a town's smith: their own stock, cheaper upgrades and Masterwork, enchanting, requests
  function smithTownNow() { var t = ui.smithTown || (S.tw ? twTown() : null); return t && E.smith && E.smith(t) ? t : null; }
  function smithView() {
    var tid = smithTownNow(); if (!tid) { ui.hview = 'map'; return mapView(); }
    var sm = E.smith(tid), tn = (E.TOWNS[tid] || {}).name || '', dc = E.smithDisc(S, tid), cap = E.smithCap(tid), tab = ui.smithTab || 'stock';
    var line = sm.hello[(new Date().getDate() + tid.length) % sm.hello.length];
    var h = '<div class="panel smith-top"><div class="row"><img class="smith-face" src="' + artUrl(sm.portrait) + '" alt=""><div style="flex:1;min-width:0"><div class="eyebrow">' + esc(sm.forge) + ' \u00B7 ' + esc(tn) + '</div><b class="big">' + esc(sm.name) + '</b><div class="small muted">' + esc(sm.title) + '</div></div>' +
      '</div>' +
      '<div class="small" style="margin-top:8px">' + esc(line) + '</div>' +
      '<div class="smith-chips"><span>Forges at Lv ' + E._i.showLv(E.smithIlv(S, tid)) + '</span><span>Masterwork to +' + cap + '</span>' + (dc ? '<span class="gold">' + dc + '% off</span>' : '') + '</div>' +
      (sm.npc && E.npcQuest ? '<div class="btns" style="margin-top:8px"><button class="btn small ghost" data-act="npc" data-arg="' + sm.id + '">' + esc(sm.name.split(' ')[0]) + '\u2019s daily jobs</button></div>' : '') +
      (sm.folk ? '<div class="btns" style="margin-top:8px"><button class="btn small ghost" data-act="smithtalk">Talk to ' + esc(sm.name.split(' ')[0]) + '</button></div>' : '') + '</div>';
    var rq = E.smithReq(S, tid);
    h += segBar('smithTab', tab, [['stock', 'Stock'], ['upgrade', 'Upgrade'], ['enchant', 'Enchant'], ['requests', 'Requests' + (rq.ready ? ' \u2713' : '')]]);
    var p = S.player, money = '<span class="gold">\u25C6 ' + p.crystals + '</span> \u00B7 <span class="shard">\u2B22 ' + (p.shards || 0) + '</span>';
    if (tab === 'stock') {
      var k = E.smithStock(S, tid); save();
      h += '<div class="panel"><div class="ptitle">' + esc(sm.name.split(' ')[0]) + '\u2019s Stock<small>' + money + ' \u00B7 new stock in ' + fmtLeftShort(k.refreshAt - Date.now()) + '</small></div>' +
        k.items.map(function (it) { return itemRowHtml(it, false, it.sold ? '<span class="muted">SOLD</span>' : '<button class="btn small gold" data-act="smithbuy" data-arg="' + it.uid + '"' + (p.crystals < it.price ? ' disabled' : '') + '>Buy<br>\u25C6 ' + it.price + '</button>'); }).join('') +
        '<div class="muted center small" style="margin-top:8px">New stock every ' + E.STOCK_HOURS + ' hours. ' + esc(sm.name.split(' ')[0]) + ' specialises in ' + sm.w.map(function (w) { return E.WEAPON_TYPES[w].name.toLowerCase() + 's'; }).join(' and ') + ', and ' + sm.a.map(function (a) { return E.ARMOR_TYPES[a].name.toLowerCase(); }).join(' and ') + '. Smiths in higher regions sell stronger gear.</div></div>';
    } else if (tab === 'upgrade') {
      var items = S.inventory.slice().sort(function (x, y) { return (S.equip[y.slot] === y.uid ? 1 : 0) - (S.equip[x.slot] === x.uid ? 1 : 0) || (y.plus || 0) - (x.plus || 0); });
      h += '<div class="panel"><div class="ptitle">Upgrade<small>' + money + '</small></div><div class="small muted" style="margin-bottom:8px">Cheaper here than on the Gear tab' + (dc ? ', and ' + dc + '% off on top for your help' : '') + '. Past +' + E.MAX_PLUS + ' is Masterwork, which only a smith can do: ' + esc(sm.name.split(' ')[0]) + ' goes up to +' + cap + '.</div>' +
        items.map(function (it) {
          var pl = it.plus || 0;
          if (pl >= cap) return itemRowHtml(it, false, '<span class="muted small">+' + pl + '<br>max here</span>');
          var c = E.smithUpCost(S, tid, it), poor = (p.shards || 0) < c.shards || p.crystals < c.cr;
          return itemRowHtml(it, false, '<button class="btn small ' + (c.mw ? 'gold' : '') + '" data-act="smithup" data-arg="' + it.uid + '"' + (poor ? ' disabled' : '') + '>' + (c.mw ? 'Masterwork' : 'Upgrade') + ' +' + (pl + 1) + '<br>\u2B22 ' + c.shards + ' \u25C6 ' + c.cr + '</button>');
        }).join('') + '</div>';
    } else if (tab === 'enchant') {
      var eid = ui.smithEnch && sm.ench.some(function (e) { return e.id === ui.smithEnch; }) ? ui.smithEnch : sm.ench[0].id, en = sm.ench.filter(function (e) { return e.id === eid; })[0];
      h += '<div class="panel"><div class="ptitle">Enchant<small>' + money + '</small></div><div class="small muted" style="margin-bottom:8px">One enchantment per piece. A new one replaces the old.</div>' +
        sm.ench.map(function (e) {
          var eff = e.el ? E.ELEMENTS[e.el].icon + ' ' + E.ELEMENTS[e.el].name + ' on a weapon, ' + E.ELEMENTS[e.el].name.toLowerCase() + ' resistance on armour' : ({ crit: 'Critical', dodge: 'Dodge', double: 'Double strike', lifesteal: 'Lifesteal', critDmg: 'Critical damage', hp: 'HP', mp: 'MP regen' }[e.k]) + ' +' + E.smithEnchVal(e, tid) + (e.k === 'hp' || e.k === 'mp' ? '' : '%');
          return '<div class="smith-ench' + (e.id === eid ? ' on' : '') + '" data-act="smithench" data-arg="' + e.id + '"><b>' + esc(e.name) + '</b><div class="small">' + esc(eff) + '</div><div class="tiny muted">' + esc(e.d) + '</div></div>';
        }).join('') +
        '<div class="eyebrow" style="margin-top:10px">PICK A PIECE FOR ' + esc(en.name.toUpperCase()) + '</div>' +
        S.inventory.map(function (it) {
          var c = E.smithEnchCost(S, tid, it), poor = (p.shards || 0) < c.shards || p.crystals < c.cr, same = it.ench && it.ench.id === en.id && it.ench.by === tid;
          return itemRowHtml(it, false, (it.ench ? '<div class="tiny gold">' + esc(it.ench.name) + '</div>' : '') + (same ? '<span class="muted small">has it</span>' : '<button class="btn small" data-act="smithdo" data-arg="' + it.uid + '"' + (poor ? ' disabled' : '') + '>Enchant<br>\u2B22 ' + c.shards + ' \u25C6 ' + c.cr + '</button>'));
        }).join('') + '</div>';
    } else {
      h += '<div class="panel"><div class="ptitle">Requests<small>' + (rq.done ? 'all three done' : 'request ' + (rq.stage + 1) + ' of 3') + '</small></div>';
      if (rq.done) {
        var mi = rq.made ? E.itemByUid(S, rq.made) : null;
        h += '<div class="small">' + esc(sm.name.split(' ')[0]) + ' has nothing more to ask. Everything here is 20% off for you, for good.</div>' + (mi ? '<div class="loot" style="margin-top:8px">' + itemRowHtml(mi, true) + '</div>' : '<div class="small muted" style="margin-top:6px">You hold ' + esc(sm.u.name) + ' no longer, but the forge remembers it.</div>');
      } else {
        var sa = spiritArt(rq.id, 0);
        h += '<div class="row smith-req">' + artImg(sa, 72) + '<div style="flex:1;min-width:0"><b>' + esc(rq.need + ' ' + rq.parts) + '</b><div class="small">from ' + esc(rq.mythos) + ' (any form) in ' + esc(rq.place) + '</div>' +
          '<div class="small gold">Reward: ' + esc(rq.reward) + '</div>' + (rq.fee ? '<div class="tiny muted">Forging fee \u25C6 ' + rq.fee + '</div>' : '') +
          (rq.on ? '<div class="qlog-bar" style="margin-top:6px"><i style="width:' + Math.round(rq.have / rq.need * 100) + '%"></i></div><div class="tiny">' + rq.have + ' / ' + rq.need + '</div>' : '') + '</div></div>' +
          '<div class="small muted" style="margin-top:6px">' + (rq.on ? 'Beat or catch ' + esc(rq.mythos) + ' in ' + esc(rq.region) + '. It turns up more often there while you look for it, and leaves a part most of the time (always after a miss).' : 'Take the request and ' + esc(rq.mythos) + ' turns up more often in ' + esc(rq.region) + '.') + '</div>' +
          '<div class="btns" style="margin-top:8px">' + (!rq.on ? '<button class="btn gold" data-act="smithtake">Take request</button>' : rq.ready ? '<button class="btn gold" data-act="smithturn"' + (rq.fee && p.crystals < rq.fee ? ' disabled' : '') + '>Hand in' + (rq.fee ? ' \u00B7 \u25C6 ' + rq.fee : '') + '</button>' : '<button class="btn small ghost" data-act="smithdrop">Set aside</button>') + '</div>';
        if (rq.stage === 2) h += '<div class="small muted" style="margin-top:8px">\u201C' + esc(sm.u.story) + '\u201D</div>';
      }
      h += '</div>';
    }
    return h;
  }
  function smithRe() { var y = ($('#main') || {}).scrollTop || 0; save(); render(); var mn = $('#main'); if (mn) mn.scrollTop = y; }
  ACTIONS.smithback = function () { ui.hview = 'map'; render(); };
  ACTIONS.smithTab = function (v) { ui.smithTab = v; render(); $('#main').scrollTop = 0; };
  ACTIONS.smithtalk = function () { var t = smithTownNow(); if (t) personModal(t, E.smith(t).id); };
  ACTIONS.smithbuy = function (uid) {
    var t = smithTownNow(), it = (E.smithStock(S, t).items || []).filter(function (x) { return x.uid === uid; })[0]; if (!it) return;
    confirmBox('Buy ' + it.name + ' for ' + it.price + ' crystals?', 'Buy', function () { var r = E.smithBuy(S, t, uid); if (!r.ok) return toast(r.why); sfx('coin'); smithRe(); itemModal(r.item.uid, true); }, false);
  };
  ACTIONS.smithup = function (uid) { var t = smithTownNow(), r = E.smithUpgrade(S, t, uid); if (!r.ok) return toast(r.why); sfx('coin'); buzz(40); var it = E.itemByUid(S, uid); toast(it.name + ' is now ' + (r.mw ? 'Masterwork ' : '') + '+' + r.plus); smithRe(); };
  ACTIONS.smithench = function (id) { ui.smithEnch = id; smithRe(); };
  ACTIONS.smithdo = function (uid) {
    var t = smithTownNow(), sm = E.smith(t), eid = ui.smithEnch || sm.ench[0].id, en = sm.ench.filter(function (e) { return e.id === eid; })[0], it = E.itemByUid(S, uid); if (!it || !en) return;
    var go = function () { var r = E.smithEnchant(S, t, uid, eid); if (!r.ok) return toast(r.why); sfx('quest'); toast(it.name + ': ' + en.name); smithRe(); };
    if (it.ench) confirmBox(it.name + ' is already enchanted (' + it.ench.name + '). Replace it with ' + en.name + '?', 'Replace', go, false); else go();
  };
  ACTIONS.smithtake = function () { E.smithReqTake(S, smithTownNow()); sfx('quest'); smithRe(); };
  ACTIONS.smithdrop = function () { E.smithReqDrop(S, smithTownNow()); smithRe(); };
  ACTIONS.smithturn = function () {
    var t = smithTownNow(), sm = E.smith(t), r = E.smithReqTurnIn(S, t); if (!r.ok) return toast(r.why);
    sfx('quest'); buzz(60); smithRe();
    if (r.item) itemModal(r.item.uid, true); else sysMsg('[ ' + esc(sm.forge) + ' ]', 'REQUEST DONE', esc(sm.name.split(' ')[0] + ' will remember this. Everything here is now ' + r.disc + '% off for you.'));
  };
  ACTIONS.restock = function () {
    var ri = E.restockInfo(S);
    confirmBox('Pay ' + ri.price + ' crystals for a fresh Armory stock? The current pieces go away.', 'Restock', function () {
      var r = E.restockArmory(S); if (r.error) return toast(r.error);
      sfx('coin'); save(); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y;
    }, false);
  };
  ACTIONS.buy = function (uid) {
    var it = E.shopStock(S).filter(function (x) { return x.uid === uid; })[0]; if (!it) return;
    confirmBox('Buy ' + it.name + ' for ' + it.price + ' crystals?', 'Buy', function () {
      var r = E.buyItem(S, uid);
      if (!r.ok) { toast(r.why); return; }
      save(); render();
      itemModal(r.item.uid, true);
    }, false);
  };
  ACTIONS.item = function (uid) { itemModal(uid); };
  ACTIONS.noop = function () { };
  ACTIONS.sellmode = function () { ui.sellMode = true; ui.sellSel = {}; render(); };
  ACTIONS.sellcancel = function () { ui.sellMode = false; ui.sellSel = {}; render(); };
  ACTIONS.sellpick = function (uid) { ui.sellSel[uid] = !ui.sellSel[uid]; var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; };
  ACTIONS.sellweak = function () { E.weakerItems(S).forEach(function (it) { ui.sellSel[it.uid] = true; }); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; };
  function bulkSell(uids) {
    var v = uids.reduce(function (t, u) { var it = E.itemByUid(S, u); return t + (it ? E.sellPrice(it) : 0); }, 0);
    confirmBox('Sell ' + uids.length + ' item' + (uids.length === 1 ? '' : 's') + ' for ' + v + ' crystals?', 'Sell', function () {
      var r = E.sellItems(S, uids); ui.sellMode = false; ui.sellSel = {};
      save(); render(); toast('Sold ' + r.n + ' for \u25C6 ' + r.total);
    });
  }
  ACTIONS.sellgo = function () { bulkSell(Object.keys(ui.sellSel).filter(function (u) { return ui.sellSel[u]; })); };
  ACTIONS.sellweakall = function () { bulkSell(E.weakerItems(S).map(function (it) { return it.uid; })); };
  function itemModal(uid, fresh) {
    var it = E.itemByUid(S, uid); if (!it) return;
    var r = E.rarityById(it.rarity), eq = S.equip[it.slot] === uid;
    var o = openModal('<div class="panel"><div class="ptitle" style="color:' + r.color + ';text-shadow:0 0 10px ' + r.color + '">' + (fresh ? 'New Gear' : 'Item') + '</div>' +
      '<div class="center">' + itemIconHtml(it, 64) + '<div class="iname" style="color:' + r.color + ';font-size:17px;margin-top:8px">' + esc(it.name) + '</div>' +
      '<div class="muted">' + E.tierName(it.tier) + ' ' + r.name + ' ' + esc((it.slot === 'weapon' ? E.WEAPON_TYPES : E.ARMOR_TYPES)[it.type].name) + (it.ilv ? ' \u00B7 found at Lv ' + it.ilv : '') + '</div></div>' +
      '<div class="ilines">' + E.itemLines(it).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>' +
      (compareText(it) ? '<div class="center" style="margin-bottom:10px">vs equipped: ' + compareText(it) + '</div>' : '') +
      '<div class="btns">' + (eq ? '<button class="btn ghost" data-x="uneq">Unequip</button>' : '<button class="btn" data-x="eq">Equip</button>') +
      (eq ? '' : '<button class="btn danger" data-x="sell">Sell \u00B7 \u25C6 ' + E.sellPrice(it) + '</button>') + '</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn small ghost" data-x="lock">' + (it.locked ? '\uD83D\uDD13 Unlock' : '\uD83D\uDD12 Lock (keep)') + '</button></div>' +
      ((it.plus || 0) < E.MAX_PLUS ? (function () { var uc = E.upgradeCostFor ? E.upgradeCostFor(S, it) : E.itemUpgradeCost(it); return '<div class="upg"><div class="muted small">Upgrade to <b>+' + ((it.plus || 0) + 1) + '</b> (+8% base stats per level, up to +' + E.MAX_PLUS + ' here; town smiths go further)</div>' +
        '<button class="btn gold" data-x="upgr"' + ((S.player.shards || 0) < uc.shards || S.player.crystals < uc.cr ? ' disabled' : '') + '>Upgrade \u00B7 \u2B22 ' + uc.shards + ' + \u25C6 ' + uc.cr + '</button>' +
        '<div class="muted small center">You have \u2B22 ' + (S.player.shards || 0) + ' Forge Shards. Contracts, Rifts and Gate elites on the Hunt tab earn more.</div></div>'; })() : '<div class="center gold" style="margin-top:8px">' + ((it.plus || 0) > E.MAX_PLUS ? 'Masterwork +' + it.plus : 'Fully upgraded (+' + E.MAX_PLUS + ')') + '</div><div class="muted small center">A town smith can take it further: Masterwork goes up to +16 to +20, higher in higher regions.</div>') + (it.unique ? '<div class="small gold center" style="margin-top:8px">Forged only by ' + esc((E.SMITHS[it.unique] || {}).name || 'a smith') + '</div>' : '') + (it.look ? '<div class="small center" style="margin-top:4px">' + esc(it.look.charAt(0).toUpperCase() + it.look.slice(1)) + '.</div>' : '') + (it.story ? '<div class="muted small center" style="margin-top:8px">\u201C' + esc(it.story) + '\u201D</div>' : '') + '</div>');
    var b1 = o.querySelector('[data-x=eq]'), b2 = o.querySelector('[data-x=uneq]'), b3 = o.querySelector('[data-x=sell]'), b4 = o.querySelector('[data-x=lock]');
    var b5 = o.querySelector('[data-x=upgr]');
    if (b5) b5.onclick = function () { var r = E.upgradeItem(S, uid); if (!r.ok) { toast(r.why); return; } save(); closeModal(o); render(); buzz(40); toast(it.name + ' is now +' + r.plus); itemModal(uid); };
    if (b4) b4.onclick = function () { var l = E.toggleLock(S, uid); save(); closeModal(o); render(); toast(l ? 'Locked. Bulk selling skips it.' : 'Unlocked'); };
    if (b1) b1.onclick = function () { E.equipItem(S, uid); save(); closeModal(o); render(); toast('Equipped ' + it.name); };
    if (b2) b2.onclick = function () { E.unequip(S, it.slot); save(); closeModal(o); render(); };
    if (b3) b3.onclick = function () {
      confirmBox('Sell ' + it.name + ' for ' + E.sellPrice(it) + ' crystals?', 'Sell', function () {
        var v = E.sellItem(S, uid); save(); closeModal(o); render(); toast('Sold for \u25C6 ' + v);
      });
    };
  }

  // ---------- JOURNEY ----------
  function cycleInfo() {
    var p = S.player, today = E.dayKey(), claimed = S.bonusDay === today;
    var done = p.streak === 0 ? 0 : claimed ? ((p.streak - 1) % 7) + 1 : p.streak % 7;
    return { done: done, claimed: claimed, nextIdx: claimed ? (done % 7) : done };
  }
  function noteCountWeek(w) {
    var n = 0, notes = questNotes(), end = E.addDays(w.start, 7);
    Object.keys(notes).forEach(function (k) { var d = notes[k].day; if (d >= w.start && d < end) n++; });
    S.quests.forEach(function (q) { if (q.proofDay && q.proofDay >= w.start && q.proofDay < end && q.proofKind && q.proofKind !== 'note') n++; });
    return Math.min(n, w.quests);
  }
  function habitStats() {
    var W = E.habitWeeks(S, 8), today = E.dayKey(), h = '';
    var maxQ = Math.max(1, Math.max.apply(null, W.map(function (w) { return w.quests; })));
    var maxS = Math.max(1, Math.max.apply(null, W.map(function (w) { return w.stepDays ? w.steps / w.stepDays : 0; })));
    var lbl = function (w) { var p = w.start.split('-'); return (+p[1]) + '/' + (+p[2]); };
    var bars = function (vals, max, color, fmt) {
      var bw = 300 / vals.length;
      return '<svg class="hchart" viewBox="0 0 300 150">' + vals.map(function (v, i) {
        var hgt = Math.round(v / max * 96), x = i * bw + 6;
        return '<rect x="' + x + '" y="' + (124 - hgt) + '" width="' + (bw - 12) + '" height="' + Math.max(1, hgt) + '" rx="3" fill="' + color + '" opacity="' + (i === vals.length - 1 ? 1 : 0.7) + '"/>' +
          (v ? '<text x="' + (x + (bw - 12) / 2) + '" y="' + (118 - hgt) + '" text-anchor="middle" class="hv">' + fmt(v) + '</text>' : '') +
          '<text x="' + (x + (bw - 12) / 2) + '" y="142" text-anchor="middle" class="hl">' + lbl(W[i]) + '</text>';
      }).join('') + '</svg>';
    };
    var thisW = W[W.length - 1], qTot = E.tallyGet ? E.tallyGet(S, 'quests') : 0;
    h += '<div class="panel"><div class="ptitle">This Week</div><div class="statgrid3">' +
      '<div><b>' + thisW.quests + '</b><span>quests done</span></div><div><b>' + thisW.clears + '/' + thisW.days + '</b><span>all-clear days</span></div>' +
      '<div><b>' + (thisW.stepDays ? Math.round(thisW.steps / thisW.stepDays).toLocaleString() : '\u2013') + '</b><span>avg steps</span></div>' +
      '<div><b>' + S.player.streak + '</b><span>day streak</span></div><div><b>' + (S.player.bestStreak || 0) + '</b><span>best streak</span></div><div><b>' + qTot + '</b><span>quests ever</span></div></div>' +
      (S.settings.proofs !== false && thisW.quests ? '<div class="muted small center" style="margin-top:6px">' + noteCountWeek(thisW) + ' of ' + thisW.quests + ' quests this week have a note, steps or a finished timer.</div>' : '') + '</div>';
    h += '<div class="panel"><div class="ptitle">Quests Done per Week</div>' + bars(W.map(function (w) { return w.quests; }), maxQ, '#3fb8ff', function (v) { return v; }) + '</div>';
    h += '<div class="panel"><div class="ptitle">All-Clear Days per Week<small>Days you finished every daily quest</small></div>' + bars(W.map(function (w) { return w.clears; }), 7, '#ffd36a', function (v) { return v; }) + '</div>';
    if (W.some(function (w) { return w.stepDays; })) h += '<div class="panel"><div class="ptitle">Average Steps per Night<small>Counted by your watch</small></div>' + bars(W.map(function (w) { return w.stepDays ? Math.round(w.steps / w.stepDays) : 0; }), maxS, '#5fd38a', function (v) { return v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v; }) + '</div>';
    var rec = S.quests.filter(function (q) { return q.type !== 'once'; });
    if (rec.length) h += '<div class="panel"><div class="ptitle">Quest Streaks</div>' + rec.map(function (q) {
      var cur = E.questStreak(q, today), best = (q.qs && q.qs.best) || 0;
      return '<div class="row hs-row"><span style="flex:1;min-width:0">' + esc(q.title) + '</span><span class="gold">\uD83D\uDD25 ' + cur + '</span><span class="muted small">best ' + best + '</span></div>';
    }).join('') + '</div>';
    var since = S.histStart || today;
    h += '<div class="muted small center">Daily records start ' + (since === today ? 'today' : 'on ' + since) + ', so the charts fill in week by week.</div>';
    return h;
  }
  // v4.4: Journey revamp. A hero banner on top, then four pages: Rewards (bounties + streak), Milestones, Story, Stats.
  function rewardLine(r) {
    var b = [];
    if (r.cr) b.push('\u25C6 ' + r.cr); if (r.xp) b.push('+' + r.xp + ' XP'); if (r.energy) b.push('\u26A1 +' + r.energy);
    if (r.potions) b.push(r.potions + ' potion' + (r.potions > 1 ? 's' : '')); if (r.seals) b.push(r.seals + ' seal' + (r.seals > 1 ? 's' : ''));
    if (r.shards) b.push('<span class="shard">\u2B22 ' + r.shards + '</span>'); if (r.shield) b.push('streak shield'); if (r.bag === 'tome') b.push('Tome of Insight');
    return b.join(' \u00B7 ');
  }
  function journeyHero() {
    var p = S.player, r = E.road(S), ready = E.bountiesReady(S) + E.claimable(S);
    return '<div class="jhero"><div class="jh-glow"></div><img class="jh-face" src="' + heroFaceUrl() + '" alt="">' +
      '<div class="jh-main"><div class="jh-name">' + esc(p.name) + (p.title ? ' <span class="jh-title">\u00AB' + esc(p.title) + '\u00BB</span>' : '') + '</div>' +
      '<div class="jh-rank">' + esc(rankName()) + ' \u00B7 Lv ' + p.level + (p.prestige ? ' \u00B7 \u2726' + p.prestige : '') + '</div>' +
      '<div class="jh-bar"><i style="width:' + Math.round(r.pct * 100) + '%"></i></div>' +
      '<div class="jh-sub">' + esc(E.roadLine(S, r)) + '</div></div>' +
      '<div class="jh-side"><div class="jh-streak">\uD83D\uDD25<b>' + p.streak + '</b></div>' + (ready ? '<div class="jh-ready">' + ready + ' ready</div>' : '') + '</div></div>';
  }
  VIEWS.journey = function () {
    var jv = ui.jview || 'rewards'; if (jv === 'road') jv = 'goals';
    var seg = segBar('jview', jv, [['rewards', 'Rewards', 'round-star', E.bountiesReady(S) > 0], ['goals', 'Milestones', 'laurels-trophy', E.claimable(S) > 0],
      ['story', 'Story', 'open-book', E.unreadCount(S) > 0], ['stats', 'Stats', 'trophy']]);
    var h = '<div class="view-title">Journey</div>' + journeyHero() + seg;
    if (jv === 'stats') return h + habitStats();
    if (jv === 'story') return h + journeyStory();
    if (jv === 'goals') return h + binderPanel() + journeyGoals();
    return h + journeyRewards();
  };
  // v8.0: the rival Binders you have met, their crests and what crests give
  function binderPanel() {
    if (!E.binderList) return '';
    var L = E.binderList(S), met = L.filter(function (x) { return x.met > 0; }), n = E.binderCrests(S), T = E.BINDER_TIERS;
    if (!met.length) return '';
    var h = '<div class="panel binders"><div class="ptitle">Rival Binders<small>' + n + ' crest' + (n === 1 ? '' : 's') + ' \u00B7 +' + (n * 0.25).toFixed(2).replace(/\.?0+$/, '') + '% XP</small></div>';
    h += met.map(function (x) {
      return '<div class="bnd-row"><img class="bnd-face" src="' + artUrl('binders/' + x.id + '.webp') + '" alt=""><div class="bnd-m"><div class="bnd-n" style="color:' + x.color + '">' + esc(x.name) + '</div>' +
        '<div class="muted small">' + esc(x.title) + (x.sig ? ' \u00B7 leads with ' + esc(x.sig) : '') + '</div></div>' +
        '<div class="bnd-c" data-noicon="1">' + T.map(function (t, i) { return '<span class="crest t' + i + (i < x.crest ? ' on' : '') + '" title="' + t + '">\u25C6</span>'; }).join('') + '</div></div>';
    }).join('');
    var left = L.length - met.length;
    if (left > 0) h += '<div class="muted small" style="margin-top:6px">' + left + ' more Binder' + (left === 1 ? ' is' : 's are') + ' out there somewhere.</div>';
    h += '<div class="muted small" style="margin-top:6px">Each crest adds 0.25% XP for you and your Mythos. Lantern Seals: ' + (S.player.lseals | 0) + '.</div>';
    return h + '</div>';
  }
  ACTIONS.jview = function (v) { ui.jview = v; render(); $('#main').scrollTop = 0; };
  ACTIONS.jcat = function (c) { ui.jcat = c; render(); };
  function bountyPanel(slot) {
    var L = E.bounties(S, slot), bo = E.bountyBonus(S, slot), end = E.bountyEndsAt(slot), left = Math.max(0, end - Date.now());
    var leftTxt = left > 86400000 ? Math.floor(left / 86400000) + 'd ' + Math.floor((left % 86400000) / 3600000) + 'h' : fmtLeftShort(left);
    var h = '<div class="panel bounties' + (slot ? ' weekly-b' : '') + '"><div class="ptitle">' + (slot ? 'Weekly' : 'Daily') + ' Bounties<small>New ones in ' + leftTxt + '</small></div>';
    h += L.map(function (b) {
      var pct = Math.round(b.have / b.need * 100);
      return '<div class="bty' + (b.claimed ? ' claimed' : b.done ? ' done' : '') + '">' + GI(b.icon, b.claimed ? '#5fd38a' : b.done ? '#ffd36a' : null, 30, 'bty-i') +
        '<div class="bty-m"><div class="bty-t">' + esc(b.text) + '</div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="bty-r">' + rewardLine(b.reward) + '</div></div>' +
        (b.claimed ? '<div class="bty-c">\u2713</div>' : b.done ? '<button class="btn small gold" data-act="bclaim" data-arg="' + slot + ':' + b.i + '">Claim</button>' : '<div class="bty-n">' + b.have + '/' + b.need + '</div>') + '</div>';
    }).join('');
    var got = L.length - bo.left;
    h += '<div class="bchest' + (bo.ready ? ' ready' : bo.claimed ? ' open' : '') + '">' + GI('open-treasure-chest', bo.claimed ? '#5fd38a' : bo.ready ? '#ffd36a' : '#6b7fa6', 40) +
      '<div class="bc-m"><b>' + esc(bo.reward.label) + '</b><div class="muted small">' + (bo.claimed ? 'Opened. Come back ' + (slot ? 'next week' : 'tomorrow') + '.' : 'Claim all ' + L.length + ' bounties to open it (' + got + '/' + L.length + ').') + '</div>' +
      '<div class="bty-r">' + rewardLine(bo.reward) + '</div></div>' + (bo.ready ? '<button class="btn small gold" data-act="bbonus" data-arg="' + slot + '">Open</button>' : '') + '</div>';
    return h + '</div>';
  }
  function journeyRewards() {
    var p = S.player;
    var ci = cycleInfo(), bonus = Math.round(E.streakXpBonus(S) * 100);
    return bountyPanel(0) + bountyPanel(1) + '<div class="panel"><div class="ptitle">Streak</div><div class="streak-top"><div class="streak-num">' + p.streak + '<small>day streak</small></div>' +
      '<div class="streak-side"><div>Best: <b>' + p.bestStreak + '</b></div><div>XP bonus: <b class="gold">+' + bonus + '%</b></div>' +
      '<div>Shields: ' + [0, 1].map(function (i) { return '<span class="shield' + (i < (p.shields || 0) ? ' on' : '') + '">\u25C8</span>'; }).join('') + '</div></div></div>' +
      '<div class="muted" style="margin:8px 0 6px">Clear every quest tonight to open the Nightly Chest. Its extra prize follows this 7-day cycle.</div><div class="cycle">' +
      E.STREAK_CYCLE.map(function (c, i) {
        var cls = i < ci.done ? ' got' : i === ci.nextIdx && !ci.claimed ? ' today' : i === ci.nextIdx ? ' next' : '';
        return '<div class="cday' + cls + '"><div class="cd-n">Day ' + (i + 1) + '</div><div class="cd-r">' + esc(c.label) + '</div>' + (i < ci.done ? '<div class="cd-c">\u2713</div>' : '') + '</div>';
      }).join('') + '</div>' +
      '<div class="muted" style="margin:10px 0 4px">Big streak milestones</div><div class="mrow">' + E.STREAK_MILESTONES.map(function (m) {
        return '<div class="mstone' + (p.bestStreak >= m.day ? ' got' : '') + '"><b>' + m.day + 'd</b><span>' + esc(m.label) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="muted" style="margin-top:8px;font-size:12px">Each streak day adds +2% quest XP, up to +30%. A shield saves your streak if you miss a day.</div></div>';
  }
  // v6.0 Atlas: the lands, regions, towns and history of the world
  function atlasHtml() {
    var W = window.WORLD_LORE; if (!W) return '';
    var open = ui.atlasOpen || '', h = '<div class="panel"><div class="ptitle">Atlas of the Known World<small>Tap a land or an age to read about it</small></div>';
    h += '<div class="atl-h" data-act="atlas" data-arg="eras"><b>The Ages</b> <span class="muted small">from the Old Kingdom to the Splitting Sky</span></div>';
    if (open === 'eras') h += W.ERAS.map(function (e) { return '<div class="small" style="margin:6px 0 0 8px"><b>' + esc(e.name) + '</b> <span class="muted">(' + esc(e.when) + ')</span><br>' + esc(e.text) + '</div>'; }).join('');
    W.LANDS.forEach(function (L) {
      var unlocked = !L.id || !E.landOpen || E.landOpen(S, L.id);
      h += '<div class="atl-h" data-act="atlas" data-arg="land' + L.id + '" style="margin-top:8px"><b>' + esc(L.name.charAt(0).toUpperCase() + L.name.slice(1)) + '</b> <span class="muted small">' + (unlocked ? esc(L.town) : 'not yet reached') + '</span></div>';
      if (open === 'land' + L.id) {
        if (!unlocked) { h += '<div class="small muted" style="margin:6px 0 0 8px">Only rumors so far. Clear every Gate before it to open the way.</div>'; return; }
        h += '<div class="small" style="margin:6px 0 0 8px">' + esc(L.text) + '</div>';
        var m = E.landMap ? E.landMap(L.id) : null;
        (m && m.regions ? m.regions : []).forEach(function (r) {
          var R = L.regions[r.id]; if (!R || (r.id && (r.land || 0) !== L.id)) return;
          h += '<div class="small" style="margin:8px 0 0 8px"><b>' + esc(r.id ? r.name : L.town) + '</b>' + (r.lvl && r.id ? ' <span class="muted">(Lv ' + E.showLv(r.lvl[0]) + '+)</span>' : '') + '<br>' + esc(R.text) + '<br><span class="muted">Landmarks: ' + esc(R.lm.join(', ')) + '</span></div>';
        });
      }
    });
    return h + '</div>';
  }
  ACTIONS.atlas = function (k) { ui.atlasOpen = ui.atlasOpen === k ? '' : k; var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; };
  function journeyStory() {
    var h = atlasHtml();
    // story
    h += '<div class="panel"><div class="ptitle">Story<small>Chapters unlock as you grow</small></div>' + E.STORY.map(function (ch, i) {
      var open = E.reqMet(S, ch.req), read = S.story.read[ch.id];
      return '<div class="chap' + (open ? '' : ' locked') + '"' + (open ? ' data-act="read" data-arg="' + ch.id + '"' : '') + '><div class="chap-n">' + (i === 0 ? 'Prologue' : 'Chapter ' + i) + '</div>' +
        '<div class="chap-t">' + (open ? esc(ch.title) : '???') + (open && !read ? ' <span class="newtag">NEW \u00B7 \u25C6' + ch.cr + '</span>' : '') + '</div>' +
        (open ? '' : '<div class="chap-req">\uD83D\uDD12 ' + esc(E.reqText(ch.req)) + '</div>') + '</div>';
    }).join('') + '</div>';
    return h;
  }
  function journeyGoals() {
    var p = S.player, h = '', cat = ui.jcat || 'all';
    // road
    var r = E.road(S);
    h += '<div class="panel"><div class="ptitle">Hunter\'s Road<small>Your Lantern Guild rank</small></div><div class="road">' + r.stops.map(function (x, i) {
      return (i ? '<div class="road-line' + (i <= r.cur ? ' on' : '') + '"></div>' : '') +
        '<div class="road-stop' + (i < r.cur ? ' past' : i === r.cur ? ' cur' : '') + '" title="' + esc(x.name) + '"><div class="rs-b">' + x.r + '</div><div class="rs-l">Lv ' + E.showLv(x.lv) + '</div></div>';
    }).join('') + '</div>' +
      '<div class="center" style="margin:6px 0 2px"><b>' + esc(rankName()) + '</b>' + (r.joined ? ' <span class="muted small">\u00B7 ' + r.merit + ' merit</span>' : '') + '</div>' +
      (r.next ? '<div class="daily-prog"><div class="bar"><i style="width:' + Math.round(r.pct * 100) + '%"></i></div><b>' + esc(r.next.name) + '</b></div>' : '') +
      '<div class="muted center small">' + esc(E.roadLine(S, r)) + '</div>' +
      (r.joined && r.next ? '<div class="muted center small" style="margin-top:4px">' + esc(r.next.name) + ' needs ' + r.next.merit + ' merit and Lv ' + E.showLv(r.next.lv) + '. Merit comes from quests, Gates, bounties and almost everything else you do.</div>' : '') + '</div>';
    var ready = E.claimable(S);
    h += '<div class="panel"><div class="ptitle">Milestones<small>Crystals and titles for every goal</small></div>' +
      '<div class="jcats">' + [['all', 'All', 'round-star']].concat(E.TRACK_CATS).map(function (c) {
        var n = E.TRACKS.filter(function (t) { return (c[0] === 'all' || t.cat === c[0]) && E.trackState(S, t).steps.some(function (x) { return x.done && !x.claimed; }); }).length;
        return '<button class="' + (cat === c[0] ? 'on' : '') + '" data-act="jcat" data-arg="' + c[0] + '">' + GI(c[2], null, 14) + c[1] + (n ? '<i>' + n + '</i>' : '') + '</button>';
      }).join('') + '</div>' +
      (ready ? '<div class="btns" style="margin:6px 0 2px"><button class="btn block gold" data-act="claimall">Claim all ' + ready + ' reward' + (ready > 1 ? 's' : '') + '</button></div>' : '');
    var tracks = E.TRACKS.filter(function (t) { return cat === 'all' || t.cat === cat; });
    var sorted = tracks.map(function (t) { var st = E.trackState(S, t); return { t: t, st: st, r: st.steps.some(function (x) { return x.done && !x.claimed; }) ? 0 : st.next ? 1 : 2 }; })
      .sort(function (a, b) { return a.r - b.r; });
    h += sorted.map(function (o) {
      var t = o.t, st = o.st, nx = st.next, prev = 0; st.steps.forEach(function (x) { if (x.done) prev = x.goal; });
      var pct = nx ? Math.max(0, Math.min(1, (st.value - prev) / (nx.goal - prev))) : 1, doneN = st.steps.filter(function (x) { return x.done; }).length;
      var claims = st.steps.filter(function (x) { return x.done && !x.claimed; });
      return '<div class="mtrack' + (claims.length ? ' ready' : !nx ? ' full' : '') + '">' + GI(t.icon || 'round-star', claims.length ? '#ffd36a' : !nx ? '#5fd38a' : null, 32, 'mt-i') +
        '<div class="mt-m"><div class="row"><b>' + esc(t.name) + '</b><span class="spacer"></span><span class="mt-v">' + st.value.toLocaleString() + (t.unit || '') + (nx ? ' / ' + nx.goal.toLocaleString() + (t.unit || '') : '') + '</span></div>' +
        '<div class="muted small">' + esc(t.what) + (nx ? ' \u00B7 next \u25C6' + nx.cr + (nx.title ? ' + title \u00AB' + esc(nx.title) + '\u00BB' : '') + (nx.bonus ? ' + ' + esc(nx.bonus) : '') : ' \u00B7 complete') + '</div>' +
        '<div class="bar"><i style="width:' + (pct * 100) + '%"></i></div>' +
        '<div class="mt-pips">' + st.steps.map(function (x) { return '<i class="' + (x.claimed ? 'c' : x.done ? 'r' : '') + '"></i>'; }).join('') + '<span>' + doneN + '/' + st.steps.length + '</span></div>' +
        (claims.length ? '<div class="btns" style="margin-top:6px">' + claims.map(function (x) {
          return '<button class="btn small gold" data-act="claim" data-arg="' + x.key + '">Claim ' + x.goal.toLocaleString() + (t.unit || '') + ' \u00B7 \u25C6' + x.cr + (x.title ? ' + title' : '') + (x.bonus ? ' + prize' : '') + '</button>';
        }).join('') + '</div>' : '') + '</div></div>';
    }).join('') + '</div>';
    return h;
  }
  ACTIONS.bclaim = function (arg) {
    var a = String(arg).split(':'), r = E.claimBounty(S, a[0], a[1]); if (r.error) return toast(r.error);
    save(); sfx('coin'); buzz(30); render(); toast('Bounty claimed: ' + r.reward.cr + ' crystals');
    if (r.events && r.events.length) handleEvents(r.events);
  };
  ACTIONS.bbonus = function (slot) {
    var r = E.claimBountyBonus(S, slot); if (r.error) return toast(r.error);
    save(); sfx('win'); buzz([30, 40, 60]); render();
    sysMsg('Bounties', r.reward.label.toUpperCase() + ' OPENED', rewardLine(r.reward), 'lvl', function () { if (r.events && r.events.length) handleEvents(r.events); });
  };
  ACTIONS.claimall = function () {
    var cr = 0, n = 0, titles = [];
    E.TRACKS.forEach(function (t) { E.trackState(S, t).steps.forEach(function (x) { if (x.done && !x.claimed) { var st = E.claim(S, x.key); if (st) { cr += st.cr; n++; if (st.title) titles.push(st.title); } } }); });
    if (!n) return;
    save(); sfx('coin'); buzz(40); render();
    sysMsg('Milestones', n + ' REWARD' + (n > 1 ? 'S' : '') + ' CLAIMED', '<span class="gold">+' + cr + ' crystals</span>' + (titles.length ? '<br><br>New title' + (titles.length > 1 ? 's' : '') + ': <b>' + titles.map(esc).join(', ') + '</b><br><small class="muted">Set one in Hero status.</small>' : ''), 'lvl');
  };
  // Tell the player once when a bounty is done.
  function bountyNotice() {
    if (!E.bounties || ui.battle) return;
    var B = E.bountyEnsure(S); B.note = B.note || {};
    [0, 1].forEach(function (slot) {
      E.bounties(S, slot).forEach(function (b) {
        var k = (slot ? 'w' + B.week : 'd' + B.day) + ':' + b.i;
        if (b.done && !b.claimed && !B.note[k]) { B.note[k] = 1; toast((slot ? 'Weekly' : 'Daily') + ' bounty done: ' + b.text + '. Claim it in Journey.'); sfx('quest'); }
      });
    });
    Object.keys(B.note).forEach(function (k) { if (k.indexOf('d' + B.day) !== 0 && k.indexOf('w' + B.week) !== 0) delete B.note[k]; });
  }
  ACTIONS.read = function (id) { openChapter(id); };
  function openChapter(id) {
    var r = E.readChapter(S, id); if (!r) return;
    save();
    var idx = E.STORY.indexOf(r.ch);
    var o = openModal('<div class="panel story"><div class="ptitle">' + (idx === 0 ? 'Prologue' : 'Chapter ' + idx) + '<small>' + esc(r.ch.title) + '</small></div>' +
      E.chapterText(S, r.ch).map(function (t) { return '<p class="' + (t.charAt(0) === '[' ? 'sysline' : '') + '">' + esc(t) + '</p>'; }).join('') +
      (r.first ? '<div class="center gold" style="margin:8px 0">+' + r.ch.cr + ' crystals</div>' : '') +
      '<div class="btns"><button class="btn block" data-x="ok">Continue</button></div></div>', { top: true });
    o.querySelector('[data-x=ok]').onclick = function () { closeModal(o); render(); };
    render();
  }
  ACTIONS.claim = function (key) {
    var st = E.claim(S, key); if (!st) return;
    save(); render(); buzz(40);
    sysMsg('Milestone', 'REWARD CLAIMED', '<span class="gold">+' + st.cr + ' crystals</span>' + (st.gift ? '<br><br>Prize: <b>' + esc(st.gift.text) + '</b>' + (st.gift.item ? '<div class="loot">' + itemRowHtml(st.gift.item, false) + '</div>' : '') : '') + (st.title ? '<br><br>New title unlocked: <b>' + esc(st.title) + '</b><br><small class="muted">Set it in Status.</small>' : ''), 'lvl');
  };
  ACTIONS.title = function () {
    var opts = [''].concat(S.titles);
    var o = openModal('<div class="panel"><div class="ptitle">Choose a Title</div>' + (S.titles.length ? '' : '<div class="muted center">Earn titles from milestones and long streaks in Journey.</div>') +
      '<div class="seg" style="flex-direction:column">' + opts.map(function (t) {
        return '<button class="' + ((S.player.title || '') === t ? 'on' : '') + '" data-t="' + esc(t) + '">' + (t ? esc(t) : 'No title') + '</button>';
      }).join('') + '</div></div>', { top: true });
    Array.prototype.forEach.call(o.querySelectorAll('[data-t]'), function (b) {
      b.onclick = function () { S.player.title = b.getAttribute('data-t'); save(); closeModal(o); render(); };
    });
  };
  /** Announce newly unlocked chapters. Call after anything that can make progress. */
  // v4.8 secrets: announce each one found, and every one found
  function secretNews() {
    if (!E.secretNews) return;
    E.secretNews(S).forEach(function (n) {
      sfx('evolve'); buzz([60, 40, 60, 40, 160]);
      if (n.all) sysMsg('Secrets', 'EVERY SECRET FOUND', 'You found every secret hidden in Ascend. There is nothing left to look for. Claim your last prize in Journey > Milestones > Secrets.', 'evo');
      else sysMsg('Secret Found', n.name.toUpperCase(), 'You have found ' + n.pct + '% of the secrets.' + (n.pct < 100 ? ' Keep looking.' : ''), 'evo');
    });
    if (S.secrets && S.secrets.news && !S.secrets.news.length) save();
  }
  function checkProgress() {
    secretNews();
    var jc = E.classChoice(S);
    if (jc && S.jobNotified !== jc.tier) {
      S.jobNotified = jc.tier; save();
      sysMsg('System', 'JOB CHANGE AVAILABLE', 'You can now choose your ' + JOB_STEP_NAMES[jc.tier] + '.<br><br><small class="muted">Open Status, then Class.</small>', 'lvl');
      renderNav();
    }
    // v5.5.2: a new game opens straight into the guild hall; story pop-ups wait until the opening is over
    var fresh = (S.needStarter || (S.openingDone && S.openingDone !== true)) ? [] : E.newChapters(S);
    if (fresh.length) {
      save();
      sysMsg('Story', fresh.length > 1 ? fresh.length + ' NEW CHAPTERS' : 'NEW CHAPTER',
        fresh.map(function (ch) { return '"' + esc(ch.title) + '"'; }).join('<br>') + '<br><br><small class="muted">Open Journey to read. Each chapter gives crystals the first time.</small>');
      renderNav();
    }
  }

  // ---------- LIVE LINK (GitHub) ----------
  var live = { busy: false, lastSync: 0, err: '', etag: '', reportSha: '', lastReportHash: '', timer: null };
  var netCbs = {}, netSeq = 0;
  window.__netCb = function (id, status, body, etag) { var f = netCbs[id]; delete netCbs[id]; if (f) f({ status: status, body: body, etag: etag }); };
  function net(method, url, body, etag) {
    return new Promise(function (res) {
      if (!Native || !Native.http) { res({ status: 0, body: 'Live link works in the Android app', etag: '' }); return; }
      var id = 'n' + (++netSeq);
      netCbs[id] = res;
      setTimeout(function () { if (netCbs[id]) { delete netCbs[id]; res({ status: 0, body: 'timeout', etag: '' }); } }, 30000);
      Native.http(id, method, url, body ? JSON.stringify(body) : '', etag || '');
    });
  }
  function b64enc(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64dec(b) { return decodeURIComponent(escape(atob(String(b).replace(/\s/g, '')))); }
  function hasToken() { try { return !!(Native && Native.hasSecret('github')); } catch (e) { return false; } }
  function liveReady() { return !!(S.live && S.live.repo && hasToken()); }
  var SYNC_BRANCH = 'sync';
  function apiUrl(path, ref) { return 'https://api.github.com/repos/' + S.live.repo + '/contents/' + path + (ref ? '?ref=' + SYNC_BRANCH : ''); }
  function netErr(r) {
    if (r.status === 0) return 'No connection (' + (r.body || 'offline') + ')';
    if (r.status === 401) return 'GitHub rejected the access key. It may be wrong or expired.';
    if (r.status === 403) return 'The access key can\'t use this repo. Check its permissions.';
    if (r.status === 404) return 'Repo not found, or the key can\'t see it.';
    return 'GitHub error ' + r.status;
  }

  /** Applies quest completions sent from the Ascend watch app (watch.json). The phone stays the source of truth. */
  async function stepsPoll() {
    var r = await net('GET', apiUrl('steps.json', true), null, live.sEtag || '');
    if (r.status !== 200) return;
    live.sEtag = r.etag;
    var data = JSON.parse(b64dec(JSON.parse(r.body).content));
    var before = E.stepsToday(S);
    var evs = E.applySteps(S, data.day, data.steps);
    if (S.stepLog && S.stepLog.day === data.day && S.stepLog.count === Math.round(+data.steps || 0)) S.stepLog.at = +data.at || Date.now();
    if (E.stepsToday(S) === before && !evs.length) return;
    save();
    if (!ui.battle && !modalStack.length) render();
    var qe = evs.filter(function (e) { return e.type === 'quest'; })[0];
    if (qe) toast('\uD83D\uDC63 Step quest complete: +' + qe.xp + ' XP');
    handleEvents(evs.filter(function (e) { return e.type !== 'quest'; }));
    checkProgress(); liveReport(false);
  }
  async function watchPoll() {
    try { await stepsPoll(); } catch (e) { }
    var r = await net('GET', apiUrl('watch.json', true), null, live.wEtag || '');
    if (r.status !== 200) return;
    live.wEtag = r.etag;
    var data = JSON.parse(b64dec(JSON.parse(r.body).content));
    var today = E.dayKey(), done = [];
    var ops = (data.ops || []).filter(function (o) { return +o.seq > (S.live.watchSeq || 0); }).sort(function (a, b) { return a.seq - b.seq; });
    if (!ops.length) return;
    ops.forEach(function (o) {
      S.live.watchSeq = +o.seq;
      if (o.op !== 'complete' || (o.at ? E.dayKey(new Date(+o.at)) : o.day) !== today) return;
      var q = S.quests.filter(function (x) { return x.id === o.id; })[0];
      if (!q || E.isDoneToday(q, today)) return;
      var evs = E.completeQuest(S, q.id, today);
      done.push(q.title);
      handleEvents(evs.filter(function (e) { return e.type !== 'quest'; }));
    });
    save();
    if (done.length) {
      if (!ui.battle && !modalStack.length) render();
      buzz(40); toast('\u231A From your watch: ' + done.join(', '));
      checkProgress();
    }
    liveReport(true);
  }
  // ---------- v3.2: live sprites ----------
  // Claude pushes WebP sprites to branch "sprites" of the sync repo (sprites/manifest.json lists path -> hash).
  // The app downloads changed files into its own files folder and uses them in place of the built-in art.
  var SPRITE_BRANCH = 'sprites', spr = { busy: false, at: 0, etag: '', err: '', lastCount: 0 };
  var dlCbs = {}, dlSeq = 0;
  window.__dlCb = function (id, status) { var f = dlCbs[id]; delete dlCbs[id]; if (f) f(status); };
  function dl(url, name) {
    return new Promise(function (res) {
      var id = 'd' + (++dlSeq); dlCbs[id] = res;
      setTimeout(function () { if (dlCbs[id]) { delete dlCbs[id]; res(0); } }, 45000);
      Native.download(id, url, name);
    });
  }
  function sprFile(path) { return path.replace(/[^A-Za-z0-9_.-]/g, '_'); }
  function sprState() { try { return JSON.parse(localStorage.getItem('ascendSprites') || '') || { files: {} }; } catch (e) { return { files: {} }; } }
  function sprSave(st) { try { localStorage.setItem('ascendSprites', JSON.stringify(st)); } catch (e) { } }
  // v8.4: art built into this version is newer than these older live copies, so the built-in pictures win
  var BUILTIN_NEWER = { 'hero/face.webp': 1, 'hero/hero.webp': 1, 'walk/hero/original.webp': 1 };
  ['orla', 'wenna', 'tavish', 'odda', 'fen', 'brisk'].forEach(function (id) { BUILTIN_NEWER['town/hollowfen/' + id + '.webp'] = 1; BUILTIN_NEWER['walk/town/hollowfen/' + id + '.webp'] = 1; });
  ['emberbrawler', 'frostmage', 'shadowhuntress', 'stormrogue', 'sunknight', 'tidewarden', 'verdantranger', 'voidseer'].forEach(function (id) { BUILTIN_NEWER['hero/portraits/' + id + '.webp'] = 1; BUILTIN_NEWER['walk/hero/' + id + '.webp'] = 1; });
  ['corvin', 'kestra', 'lysa', 'mirela', 'netta', 'ouma', 'sela', 'senna', 'tamsin', 'ysmay'].forEach(function (id) { BUILTIN_NEWER['town/veyl/' + id + '.webp'] = 1; BUILTIN_NEWER['walk/town/veyl/' + id + '.webp'] = 1; });
  function sprRebuild() {
    var base = ''; try { base = Native && Native.spriteBase ? Native.spriteBase() : ''; } catch (e) { base = ''; }
    if (window.ASCEND_WEB) return;
    LIVE_ART = {};
    if (!base) return;
    var st = sprState();
    Object.keys(st.files || {}).forEach(function (k) { if (!BUILTIN_NEWER[k]) LIVE_ART[k] = base + sprFile(k) + '?' + st.files[k]; });
  }
  async function spritesPoll(force) {
    if (!liveReady() || spr.busy || !Native || !Native.download) return;
    if (!force && Date.now() - spr.at < 10 * 60000) return;
    spr.busy = true; spr.at = Date.now();
    try {
      var r = await net('GET', 'https://api.github.com/repos/' + S.live.repo + '/contents/sprites/manifest.json?ref=' + SPRITE_BRANCH, null, spr.etag);
      if (r.status === 304 || r.status === 404) { spr.err = ''; return; }
      if (r.status !== 200) { spr.err = netErr(r); return; }
      var man = JSON.parse(b64dec(JSON.parse(r.body).content)), files = man.files || {};
      var st = sprState(), got = 0, failed = 0;
      var todo = Object.keys(files).filter(function (k) { return /^[A-Za-z0-9_\/.-]+\.webp$/.test(k) && k.indexOf('..') < 0 && st.files[k] !== files[k]; });
      for (var i = 0; i < todo.length; i++) {
        var k = todo[i];
        var status = await dl('https://api.github.com/repos/' + S.live.repo + '/contents/sprites/' + k.split('/').map(encodeURIComponent).join('/') + '?ref=' + SPRITE_BRANCH, sprFile(k));
        if (status === 200) { st.files[k] = files[k]; got++; if (got % 10 === 0) sprSave(st); } else failed++;
      }
      Object.keys(st.files).forEach(function (k) { if (!(k in files)) { delete st.files[k]; got++; } });
      sprSave(st);
      if (!failed) spr.etag = r.etag;
      spr.err = failed ? failed + ' sprite(s) failed to download; will retry.' : '';
      if (got) {
        sprRebuild(); spr.lastCount = got;
        if (!ui.battle && !modalStack.length) render();
        toast('New Mythos art arrived (' + got + ')');
      }
    } catch (e) {
      spr.err = 'Could not update sprites: ' + e.message;
    } finally { spr.busy = false; }
  }
  ACTIONS.sprnow = function () { spr.etag = ''; spritesPoll(true); toast('Checking for new art'); };

  async function livePoll(quiet) {
    if (!liveReady() || live.busy) return;
    live.busy = true;
    try { await watchPoll(); } catch (e) { }
    spritesPoll(false);
    try {
      var r = await net('GET', apiUrl('orders.json', true), null, live.etag);
      if (r.status === 304) { live.err = ''; live.lastSync = Date.now(); return; }
      if (r.status === 404 || r.status === 403) {
        var rr = await net('GET', 'https://api.github.com/repos/' + S.live.repo, null, '');
        if (rr.status === 200) { live.err = r.status === 403 ? 'The key can see the repo but can\'t read files. Set Contents to Read and write.' : ''; live.lastSync = Date.now(); return; }
        live.err = await diagnose();
        if (!live.err) { setTimeout(function () { livePoll(quiet); }, 50); }
        return;
      }
      if (r.status !== 200) { live.err = r.status === 401 ? await diagnose() : netErr(r); return; }
      live.etag = r.etag; live.err = ''; live.lastSync = Date.now();
      var data = JSON.parse(b64dec(JSON.parse(r.body).content));
      var pending = (data.orders || []).filter(function (o) { return +o.seq > (S.live.seq || 0); }).sort(function (a, b) { return a.seq - b.seq; });
      if (!pending.length) return;
      var lines = [];
      pending.forEach(function (o) {
        var plan = E.runOrders(S, { ascend: 1, ops: o.ops || [], remote: true }, true);
        plan.forEach(function (p) { lines.push('<div class="order-line' + (p.ok ? '' : ' bad') + '"><span class="op op-' + esc(p.op) + '">' + esc(String(p.op).toUpperCase()) + '</span>' + esc(p.label) + (p.ok ? '' : ' <span class="red">(' + esc(p.why) + ')</span>') + '</div>'); });
        S.live.seq = +o.seq;
      });
      save();
      if (!ui.battle && !modalStack.length) render();
      buzz(60);
      sysMsg('Live Link', 'QUESTS UPDATED', '<div style="text-align:left">' + lines.join('') + '</div><small class="muted">Sent by Claude</small>');
      checkProgress();
      liveReport(true);
    } catch (e) {
      live.err = 'Could not read orders: ' + e.message;
    } finally {
      live.busy = false;
      if (ui.tab === 'system' && !ui.battle && !modalStack.length) render();
    }
  }

  async function liveReport(force) {
    if (!liveReady()) return;
    var rep = JSON.parse(E.exportReport(S));
    rep.appliedSeq = S.live.seq || 0;
    rep.player.class = E.className(S);
    // extra detail for the Ascend watch app
    var pl = S.player;
    rep.player.xp = pl.xp; rep.player.xpNeed = E.xpNeeded(pl.level); rep.player.stats = pl.stats;
    rep.player.energy = pl.energy; rep.player.shards = pl.shards || 0; rep.player.potions = pl.potions; rep.player.points = pl.points;
    rep.event = S.event ? { title: S.event.title, end: S.event.end, done: !!S.event.done } : null;
    rep.hunt = huntSummary(); rep.player.seals = pl.seals || 0; rep.player.face = faceFile(); rep.look = uiLook();
    rep.cards = watchCards();
    try { rep.codex = codexWatch(); } catch (e) { }
    try { rep.tonight = tonightSummary(); rep.areas = areasWatch(); } catch (e) { }
    rep.watchSeq = S.live.watchSeq || 0;
    rep.resetHour = S.settings.resetHour | 0; rep.dayEnd = E.dayEnd(); rep.player.steps = E.stepsToday(S);
    (rep.quests || []).forEach(function (q) { var o = S.quests.filter(function (x) { return x.id === q.id; })[0]; if (o) q.lastDone = o.lastDone || ''; });
    var h = hashStr(JSON.stringify(rep));
    if (!force && h === live.lastReportHash) return;
    rep.updatedAt = new Date().toISOString();
    var body = { message: 'Ascend report', branch: SYNC_BRANCH, content: b64enc(JSON.stringify(rep, null, 1)) };
    for (var attempt = 0; attempt < 2; attempt++) {
      if (!live.reportSha) {
        var g = await net('GET', apiUrl('report.json', true), null, '');
        if (g.status === 200) { try { live.reportSha = JSON.parse(g.body).sha; } catch (e) { } }
      }
      if (live.reportSha) body.sha = live.reportSha; else delete body.sha;
      var r = await net('PUT', apiUrl('report.json'), body, '');
      if (r.status === 200 || r.status === 201) {
        try { live.reportSha = JSON.parse(r.body).content.sha; } catch (e) { live.reportSha = ''; }
        live.lastReportHash = h; return;
      }
      if (r.status === 409 || r.status === 422) { live.reportSha = ''; continue; }
      live.err = netErr(r); return;
    }
  }
  var reportTimer = null;
  function scheduleReport() {
    if (!liveReady()) return;
    clearTimeout(reportTimer);
    reportTimer = setTimeout(function () { liveReport(false); }, 5000);
  }
  setInterval(function () { if (document.visibilityState !== 'hidden') livePoll(true); }, 45000);

  /** Works out why the repo can't be reached. Returns '' if it fixed the repo name itself. */
  async function diagnose() {
    var u = await net('GET', 'https://api.github.com/user', null, '');
    if (u.status === 0) return netErr(u);
    if (u.status === 401) return 'GitHub rejected the key. Copy it again (it starts with github_pat_) and paste it with Change key.';
    var login = ''; try { login = JSON.parse(u.body).login; } catch (e) { }
    var rl = await net('GET', 'https://api.github.com/user/repos?per_page=100', null, '');
    var names = []; try { names = JSON.parse(rl.body).map(function (x) { return x.full_name; }); } catch (e) { }
    var want = S.live.repo.toLowerCase();
    var match = names.filter(function (n) { return n.toLowerCase() === want; })[0];
    if (match) return 'The key can see ' + match + ' but can\'t read it. Set Contents to Read and write on the key.';
    var close = names.filter(function (n) { return n.toLowerCase().replace(/-+$/, '') === want.replace(/-+$/, ''); })[0] || (names.length === 1 ? names[0] : '');
    if (close) {
      S.live.repo = close; S.live.seq = S.live.seq || 0; live.etag = ''; live.reportSha = ''; save();
      toast('Using ' + close);
      return '';
    }
    return 'Signed in as ' + (login || '?') + ', but the key can\'t see "' + S.live.repo + '". ' +
      (names.length ? 'It can see: ' + names.join(', ') + '.' : 'It can see no repos: edit the key on GitHub and add your sync repo under Repository access.');
  }

  function livePanel() {
    if (window.ASCEND_WEB) return '';
    var l = S.live, h = '<div class="panel"><div class="ptitle">Live Link<small>Claude updates your quests directly</small></div>';
    if (!l || !l.repo) {
      h += '<div class="muted">Not set up. Ask Claude in chat to set up the live link, or enter it here.</div>' +
        '<div class="field" style="margin-top:10px"><label>GitHub repo (owner/name)</label><input id="lv-repo" placeholder="yourname/ascend-sync" autocapitalize="off" autocorrect="off"></div>' +
        '<div class="field"><label>Access key</label><input id="lv-key" type="password" placeholder="github_pat_..." autocomplete="off"></div>' +
        '<div class="btns"><button class="btn" data-act="livesave">Connect</button></div>';
    } else {
      var ok = hasToken();
      h += '<div class="row"><div style="flex:1;min-width:0"><b>' + esc(l.repo) + '</b><div class="muted">' +
        (!ok ? '<span class="red">Access key missing</span>' : live.err ? '<span class="red">' + esc(live.err) + '</span>' :
          live.lastSync ? '<span class="green">Connected</span> \u00B7 checked ' + fmtTime(live.lastSync) : 'Waiting for first check') +
        ' \u00B7 orders applied: ' + (l.seq || 0) + '</div></div></div>' +
        (ok ? '' : '<div class="field" style="margin-top:10px"><label>Access key</label><input id="lv-key" type="password" placeholder="github_pat_..." autocomplete="off"></div>') +
        '<div class="muted" style="margin-top:8px;font-size:12px">While Ascend is open it checks for Claude\'s changes every 45 seconds, and right away each time you open it. It also shares your quest list with Claude in the same private repo.</div>' +
        '<div class="btns" style="margin-top:10px">' + (ok ? '<button class="btn small" data-act="livesync">Check now</button><button class="btn ghost small" data-act="livekey">Change key</button>' : '<button class="btn small" data-act="livesave">Save key</button>') +
        '<button class="btn ghost small" data-act="liverepo">Change repo</button><button class="btn danger small" data-act="liveoff">Unlink</button></div>' +
        (ok ? '<div class="muted" style="margin-top:10px;font-size:12px">Live art: ' + Object.keys(sprState().files || {}).length + ' sprites from Claude' +
          (spr.err ? ' \u00B7 <span class="red">' + esc(spr.err) + '</span>' : spr.at ? ' \u00B7 checked ' + fmtTime(spr.at) : '') +
          '. New Mythos art arrives here without an app update.</div><div class="btns" style="margin-top:6px"><button class="btn ghost small" data-act="sprnow">Check for new art</button></div>' : '');
    }
    return h + '</div>';
  }
  ACTIONS.livesave = function () {
    var repoEl = $('#lv-repo'), keyEl = $('#lv-key');
    var repo = repoEl ? repoEl.value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '') : (S.live && S.live.repo);
    var key = keyEl ? keyEl.value.replace(/\s+/g, '') : '';
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo || '')) { toast('Enter the repo as owner/name'); return; }
    if (!key) { toast('Paste your access key'); return; }
    if (!S.live || S.live.repo !== repo) S.live = { repo: repo, seq: 0 };
    try { Native.setSecret('github', key); } catch (e) { toast('Live link works in the Android app'); return; }
    live.etag = ''; live.reportSha = ''; live.lastReportHash = ''; live.err = '';
    save(); render(); toast('Connecting...');
    livePoll().then(function () { liveReport(true); render(); toast(live.err ? live.err : 'Live link connected'); });
  };
  ACTIONS.livesync = function () { live.etag = ''; livePoll().then(function () { liveReport(true); render(); toast(live.err || 'Up to date'); }); };
  ACTIONS.liverepo = function () {
    var o = openModal('<div class="panel"><div class="ptitle">Repo for Live Link</div><div class="field"><input id="lv-r2" autocapitalize="off" autocorrect="off" value="' + esc(S.live.repo) + '"></div>' +
      '<div class="btns"><button class="btn" data-x="ok">Save</button></div></div>', { top: true });
    o.querySelector('[data-x=ok]').onclick = function () {
      var v = o.querySelector('#lv-r2').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(v)) { toast('Enter the repo as owner/name'); return; }
      if (v !== S.live.repo) S.live = { repo: v, seq: 0 };
      live.etag = ''; live.reportSha = ''; live.err = ''; save(); closeModal(o); render();
      ACTIONS.livesync();
    };
  };
  ACTIONS.livekey = function () { try { Native.setSecret('github', ''); } catch (e) { } render(); };
  ACTIONS.liveoff = function () {
    confirmBox('Unlink live updates? Claude will need copy-paste codes again.', 'Unlink', function () {
      try { Native.setSecret('github', ''); } catch (e) { }
      S.live = null; live.err = ''; save(); render();
    });
  };

  // ---------- CLASS ----------
  function jobChangeNote(level) {
    var t = Object.keys(E.CLASS_TIER_LEVEL || {}).map(Number).filter(function (x) { return E.CLASS_TIER_LEVEL && E.showLv(E.CLASS_TIER_LEVEL[x]) === level; })[0];
    if (!t) return '';
    if (E.classChoice(S)) return '<br><br><b class="gold">JOB CHANGE AVAILABLE</b><br><small class="muted">Open Status, then Class, to choose.</small>';
    var nx = E.classNextUnlock(S);
    return nx && nx.job ? '<br><br><small class="muted">Your next job change opens when ' + esc(nx.job.name) + ' reaches job Lv ' + nx.job.need + ' (now ' + nx.job.have + ').</small>' : '';
  }
  var JOB_STEP_NAMES = ['', 'first class', 'advanced class', 'master class', 'Exalted class', 'Transcendent class', 'Eternal class'];
  function classCard(id, opts) {
    var c = E.CLASSES[id]; opts = opts || {};
    return '<div class="ccard' + (opts.dim ? ' dim' : '') + (opts.cur ? ' cur' : '') + '" style="--cc:' + c.color + '">' +
      '<div class="cc-top"><span class="cc-tier">' + E.CLASS_TIER_NAMES[c.tier] + (c.stat ? ' \u00B7 ' + c.stat : '') + '</span>' + (opts.badge || '') + '</div>' +
      '<div class="cc-name">' + esc(c.name) + '</div><div class="cc-desc">' + esc(c.desc) + '</div>' +
      '<div class="cc-pass">' + esc(E.passiveText(c.passive)) + '</div>' +
      '<div class="cc-skills">' + c.skills.map(function (k) { return '<span>' + esc(k.name) + (k.passive ? ' (passive)' : '') + '</span>'; }).join('') + '</div>' +
      (opts.btn || '') + '</div>';
  }
  function classView() {
    var p = S.player, pa = E.classPath(S), ch = E.classChoice(S), nx = E.classNextUnlock(S);
    var h = '';
    if (ch) {
      h += '<div class="panel"><div class="ptitle">Job Change<small>Choose your ' + JOB_STEP_NAMES[ch.tier] + '. Each path has its own skills.</small></div>' +
        ch.options.map(function (id) { return classCard(id, { btn: '<button class="btn small" data-act="pickclass" data-arg="' + id + '">Become ' + esc(E.CLASSES[id].name) + '</button>' }); }).join('') + '</div>';
    } else if (!pa.length) {
      h += '<div class="panel"><div class="ptitle">Job Change<small>Unlocks at level ' + E.showLv(E.CLASS_TIER_LEVEL[1]) + '. You are level ' + p.level + '.</small></div>' +
        E.CLASS_BASES.map(function (id) { return classCard(id, { dim: true }); }).join('') + '</div>';
    }
    if (pa.length) {
      // tree for the chosen base
      var base = pa[0];
      h += '<div class="panel"><div class="ptitle">Class Tree<small>Skill points: <b class="gold">' + p.sp + '</b></small></div><div class="tree">';
      var row = [base], guardT = 0;
      while (row.length && guardT++ < 8) { h += '<div class="tree-row">' + row.map(function (a) { return treeNode(a, pa); }).join('') + '</div>'; row = [].concat.apply([], row.map(function (a) { return E.CLASSES[a].next || []; })); }
      h += '</div>';
      if (nx && !ch) h += '<div class="muted center" style="margin-top:8px">Next job change: hero Lv ' + E.showLv(nx.level) + (nx.job ? ' and ' + esc(nx.job.name) + ' job Lv ' + nx.job.need + ' (now ' + nx.job.have + ')' : '') + '.</div>';
      h += '</div>';
      pa.forEach(function (id) {
        var c = E.CLASSES[id];
        h += '<div class="panel" style="--cc:' + c.color + '"><div class="ptitle" style="color:' + c.color + ';text-shadow:0 0 10px ' + c.color + '">' + esc(c.name) + '<small>' + esc(E.passiveText(c.passive)) + '</small></div>' + jobBox(id) +
          c.skills.map(function (k) {
            var r = E.skillRank(S, k.id), cost = E.skillUpgradeCost(r), maxed = r >= E.MAX_SKILL_RANK;
            return '<div class="snode"><div class="row"><b>' + esc(k.name) + '</b><span class="tag">' + (k.passive ? 'Passive' : k.mp + ' MP') + '</span><span class="spacer"></span>' +
              '<span class="pips3">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= r ? 'on' : '') + '"></i>'; }).join('') + '</span></div>' +
              '<div class="sd">' + esc(k.desc) + '</div>' +
              '<div class="sd2">' + (r ? 'Now: ' + esc(E.skillEffText(k, r)) : 'Rank 1: ' + esc(E.skillEffText(k, 1))) + (r && !maxed ? '<br>Next: ' + esc(E.skillEffText(k, r + 1)) : '') + '</div>' +
              (maxed ? '<div class="muted" style="font-size:11px">Max rank</div>' : '<button class="btn small" data-act="upskill" data-arg="' + k.id + '"' + (E.canUpgradeSkill(S, k.id) ? '' : ' disabled') + '>' + (r ? 'Upgrade' : 'Learn') + ' \u00B7 ' + cost + ' SP</button>') + '</div>';
          }).join('') + '</div>';
      });
      h += '<div class="panel"><div class="muted">Want a different path? Reforging resets your classes and returns every skill point.</div>' +
        '<div class="btns" style="margin-top:8px"><button class="btn danger small" data-act="reforge"' + (p.crystals < E.CLASS_RESET_COST ? ' disabled' : '') + '>Reforge \u00B7 \u25C6 ' + E.CLASS_RESET_COST + '</button></div></div>';
    } else {
      h += '<div class="panel"><div class="muted">You earn 1 skill point every level from level 5. Skill points: <b class="gold">' + p.sp + '</b></div></div>';
    }
    return h;
  }
  // v5.1: each class levels on its own (from the XP you earn while it is your class)
  function jobBox(id) {
    var J = E.JOBS[id]; if (!J) return '';
    var j = E.jobOf(S, id), lv = j.lvl || 1, mx = lv >= E.JOB_MAX, need = E.jobNeed(lv), c = E.CLASSES[id], cur = E.classPath(S).slice(-1)[0] === id;
    var nextReq = (c.next || []).length ? E.JOB_REQ[c.tier + 1] : 0;
    return '<div class="jobbox"><div class="row"><b>Job Lv ' + lv + '/' + E.JOB_MAX + '</b><span class="spacer"></span><span class="small muted">' + (mx ? 'MAX' : cur ? j.xp + '/' + need + ' job XP' : 'grows only while it is your class') + '</span></div>' +
      '<div class="bar sp"><i style="width:' + (mx ? 100 : j.xp / need * 100) + '%"></i></div>' +
      '<div class="small' + (lv >= E.JOB_PERK_AT ? ' green' : ' muted') + '">' + (lv >= E.JOB_PERK_AT ? '\u2714 ' : 'Job Lv ' + E.JOB_PERK_AT + ': ') + esc(J.perkText) + '</div>' +
      '<div class="small' + (lv >= E.JOB_ABILITY_AT ? ' green' : ' muted') + '">' + (lv >= E.JOB_ABILITY_AT ? '\u2714 ' : 'Job Lv ' + E.JOB_ABILITY_AT + ': ') + 'Job ability <b>' + esc(J.ab.name) + '</b> (' + J.ab.mp + ' MP). ' + esc(J.ab.desc) + '</div>' +
      '<div class="small' + (lv >= E.JOB_ADEPT_AT ? ' green' : ' muted') + '">' + (lv >= E.JOB_ADEPT_AT ? '\u2714 ' : 'Job Lv ' + E.JOB_ADEPT_AT + ': ') + 'Adept: ' + esc(J.ab.name) + ' grows 20% stronger.</div>' +
      '<div class="small' + (lv >= E.JOB_MASTER_AT ? ' green' : ' muted') + '">' + (lv >= E.JOB_MASTER_AT ? '\u2714 ' : 'Job Lv ' + E.JOB_MASTER_AT + ': ') + 'Mastery: ' + esc(E.passiveText(E.JOB_MASTERY)) + ' for good, even after you move on or prestige.</div>' +
      (nextReq ? '<div class="small ' + (lv >= nextReq ? 'gold' : 'muted') + '">' + (lv >= nextReq ? '\u2714 Ready to advance down this path' : 'Reach job Lv ' + nextReq + ' to advance down this path') + '</div>' : '') +
      '<div class="tiny muted">Its passive is ' + Math.round(2 * Math.max(0, lv - 1)) + '% stronger from job levels.</div></div>';
  }
  function treeNode(id, pa) {
    var c = E.CLASSES[id], on = pa.indexOf(id) >= 0;
    var possible = !on && (c.tier === pa.length + 1) && (E.CLASSES[pa[pa.length - 1]] || {}).next && E.CLASSES[pa[pa.length - 1]].next.indexOf(id) >= 0;
    var lv = E.CLASS_TIER_LEVEL[c.tier];
    var jq = c.tier > 1 ? E.JOB_REQ[c.tier] : 0;
    return '<div class="tnode' + (on ? ' on' : possible ? ' open' : ' off') + '" style="--cc:' + c.color + '"><div class="tn-n">' + esc(c.name) + '</div><div class="tn-l">' + (on ? 'Job Lv ' + E.jobLvl(S, id) : 'Lv ' + E.showLv(lv) + (jq ? ' \u00B7 job ' + jq : '')) + '</div></div>';
  }
  ACTIONS.sview = function (v) { ui.sview = v; render(); };
  ACTIONS.pickclass = function (id) {
    var c = E.CLASSES[id];
    confirmBox('Become a ' + c.name + '? You can change paths later by reforging for ' + E.CLASS_RESET_COST + ' crystals.', 'Become ' + c.name, function () {
      if (E.chooseClass(S, id)) {
        save(); render(); buzz(80);
        sysMsg('Job Change', c.name.toUpperCase(), esc(c.desc) + '<br><br>' + esc(E.passiveText(c.passive)) + '<br><br><small class="muted">Spend skill points below to learn ' + esc(c.skills[0].name) + ' and ' + esc(c.skills[1].name) + '.</small>', 'lvl');
      }
    }, false);
  };
  ACTIONS.upskill = function (id) { if (E.upgradeSkill(S, id)) { save(); render(); buzz(30); } };
  ACTIONS.reforge = function () {
    confirmBox('Reforge your class path for ' + E.CLASS_RESET_COST + ' crystals? Your classes are cleared and every skill point comes back.', 'Reforge', function () {
      if (E.resetClass(S)) { save(); render(); toast('Path reforged'); }
    });
  };
  function statusSwitch() {
    var ch = E.classChoice(S);
    return '<div class="seg" style="margin-bottom:12px"><button class="' + (ui.sview !== 'class' ? 'on' : '') + '" data-act="sview" data-arg="stats">Stats</button>' +
      '<button class="' + (ui.sview === 'class' ? 'on' : '') + '" data-act="sview" data-arg="class">Class' + (ch ? ' \u2022' : '') + '</button></div>';
  }

  // ---------- TRAIN ----------
  ACTIONS.upg = function (id) {
    var y = $('#main').scrollTop;
    var r = E.trainAlly(S, id);
    if (r) { save(); render(); $('#main').scrollTop = y; var f = E.allyForm(id, S.allies[id].lvl); toast(f.name + (r.up ? ' reached Lv ' + S.allies[id].lvl : ' trained (+' + r.xp + ' XP)')); showEvolutions(); }
  };
  ACTIONS.potion = function () { var r = E.shopBuy(S, 'potion', 1); if (r.error) return toast(r.error); save(); render(); toast('Bought a potion'); };
  ACTIONS.tonic = function () { var y = $('#main').scrollTop, r = E.shopBuy(S, 'tonic', 1); if (r.error) return toast(r.error); save(); render(); $('#main').scrollTop = y; toast('Bought a Cleansing Tonic'); };
  ACTIONS.bond = function (id) { bondGame(id); };
  /** v7.7 bond: "Read its mood". No timing: the Mythos shows how it feels, you pick how to respond. 3 rounds. */
  var BOND_ACTS = [['play', 'Play', 'ball'], ['feed', 'Feed', 'meat'], ['groom', 'Groom', 'feather'], ['train', 'Train', 'crossed-swords'], ['calm', 'Sit quietly', 'campfire']];
  var BOND_ACT_NAME = { play: 'playing', feed: 'treats', groom: 'grooming', train: 'training', calm: 'quiet time' };
  var MOODS = [
    { k: 'restless', best: 'play', ok: 'train', anim: 'bm-bounce', lines: ['{n} bounds in a circle around you and keeps looking back to see if you will follow.', '{n} drops a stick at your feet, steps back and waits, tail and all twitching.', '{n} can\u2019t sit still. {E} keeps darting off and racing back.'] },
    { k: 'hungry', best: 'feed', ok: 'calm', anim: 'bm-sniff', lines: ['{n} sniffs at your bag, then looks up at you with very wide eyes.', '{n}\u2019s stomach makes a noise you can hear from here. It looks a little embarrassed.', '{n} keeps nosing at the pouch where you keep the travel food.'] },
    { k: 'tired', best: 'calm', ok: 'groom', anim: 'bm-droop', lines: ['{n} sinks down beside you and its eyes keep sliding shut.', '{n} yawns so wide that {e} flickers out for a moment.', '{n} leans its whole weight against your leg and sighs.'] },
    { k: 'proud', best: 'train', ok: 'play', anim: 'bm-puff', lines: ['{n} puffs itself up and strikes a pose, clearly waiting for you to notice.', '{n} shows off a move it learned in the last fight, then looks at you for a verdict.', '{n} marches up and down like it is the captain of the party.'] },
    { k: 'scruffy', best: 'groom', ok: 'calm', anim: 'bm-shake', lines: ['{n} is covered in dust from the road and keeps shaking itself, with little luck.', 'Something is tangled in {n}\u2019s back and it can\u2019t quite reach it.', '{n} scratches at one spot over and over, then gives you a hopeful look.'] },
    { k: 'nervous', best: 'calm', ok: 'feed', anim: 'bm-tremble', lines: ['{n} flinches at every sound from the brush and stays close to your heels.', '{n} keeps glancing at the trees. {E} is dimmer than usual.', 'A bird takes off nearby and {n} nearly jumps into your arms.'] },
    { k: 'curious', best: 'play', ok: 'groom', anim: 'bm-tilt', lines: ['{n} tilts its head at a beetle, then at you, as if you might explain it.', '{n} pokes at a strange stone and rolls it over to you.', '{n} keeps sniffing your sleeve, very interested in where you have been.'] },
    { k: 'sulky', best: 'feed', ok: 'groom', anim: 'bm-turn', lines: ['{n} sits with its back to you. It peeks over its shoulder once, then looks away again.', '{n} has not forgotten that you benched it in the last fight.', '{n} lets out a long, dramatic sigh, loud enough for you to hear.'] },
    { k: 'bored', best: 'train', ok: 'play', anim: 'bm-sway', lines: ['{n} flops over and stares at the sky. Nothing is happening and it would like that to change.', '{n} swats at the grass without much interest.', '{n} keeps looking toward the road, as if hoping for a fight.'] },
    { k: 'chilly', best: 'groom', ok: 'calm', anim: 'bm-tremble', lines: ['{n} curls up tight and shivers in the wind.', '{n} edges closer to you, looking for somewhere warm.', '{n}\u2019s breath clouds in the air and it tucks itself in small.'] },
    { k: 'cheerful', best: 'play', ok: 'train', anim: 'bm-bounce', lines: ['{n} is in a wonderful mood and chirps at everything it sees.', '{n} rolls in the grass, perfectly happy, then looks at you to join in.', '{n} hums a tune only it knows and nudges your hand.'] },
    { k: 'thoughtful', best: 'calm', ok: 'train', anim: 'bm-still', lines: ['{n} sits very still and watches the horizon for a long time.', '{n} seems to be thinking hard about something far away.', '{n} settles beside you and looks at the clouds, in no hurry at all.'] },
  ];
  var EL_FLAIR = { fire: 'its flame', water: 'its glistening skin', earth: 'its stony hide', storm: 'its crackle of static', frost: 'its frosty glow', light: 'its soft light', shadow: 'its shadow' };
  var ROLE_LIKE = { Guardian: 'train', Tank: 'feed', Brawler: 'train', Striker: 'play', Assassin: 'calm', Caster: 'calm', Healer: 'groom', Trickster: 'play', Legend: 'calm' };
  function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /** Each Mythos line has a favourite and a pet hate, from its role and nature. Learned by playing. */
  function bondTaste(id) {
    var d = E.allyDef(id) || {}, h = hashStr(id), keys = BOND_ACTS.map(function (x) { return x[0]; });
    var like = h % 3 ? (ROLE_LIKE[d.role] || keys[h % 5]) : keys[h % 5];
    var rest = keys.filter(function (k) { return k !== like; }), dislike = rest[(h >>> 4) % rest.length];
    return { like: like, dislike: dislike };
  }
  function bondTasteKnown(id) { var a = S.allies[id] || {}; return a.taste || {}; }
  function bondTasteLine(id) {
    var t = bondTaste(id), k = bondTasteKnown(id), out = [];
    if (k.like) out.push('loves ' + BOND_ACT_NAME[t.like]);
    if (k.dislike) out.push('isn\u2019t keen on ' + BOND_ACT_NAME[t.dislike]);
    return out.length ? out.join(', ') : '';
  }
  function bondGame(id, after) {
    if (E.bondPlaysLeft(S) <= 0) return toast('No bond time left today. It comes back tomorrow.');
    var a = S.allies[id], F = E.allyFormA ? E.allyFormA(id, a) : E.allyForm(id, a.lvl), d = E.allyDef(id) || {}, name = a.nick || F.name;
    var taste = bondTaste(id), round = 0, score = 0, picks = [], seen = {}, mood = null, o = null;
    var flair = EL_FLAIR[d.el] || 'its glow';
    function pickMood() {
      var pool = MOODS.filter(function (m) { return !seen[m.k]; }), m = pool[Math.floor(Math.random() * pool.length)];
      seen[m.k] = 1; return { m: m, line: m.lines[Math.floor(Math.random() * m.lines.length)].replace(/\{n\}/g, name).replace(/\{e\}/g, flair).replace(/\{E\}/g, flair.charAt(0).toUpperCase() + flair.slice(1)) };
    }
    function view(react) {
      var known = bondTasteKnown(id);
      return '<div class="panel bondg"><div class="ptitle">Bond<small>Read its mood \u00B7 ' + (round + 1) + ' of 3</small></div>' +
        '<div class="center"><b class="pink">' + esc(name) + '</b> <span class="muted small">\u2665 ' + (a.bond || 0) + '/' + E.MAX_BOND + '</span></div>' +
        '<div class="bg-spirit ' + (react ? react.anim : mood.m.anim) + '">' + spiritImg(id, F.art != null ? F.art : F.idx, 2.4) + '</div>' +
        '<div class="bm-line">' + esc(react ? react.text : mood.line) + '</div>' +
        (react ? '<button class="btn block pinkb" data-x="next">' + (round >= 2 ? 'See how it went' : 'Next') + '</button>' :
          '<div class="bm-acts">' + BOND_ACTS.map(function (x) {
            var tag = known.like && taste.like === x[0] ? ' <span class="bm-like">\u2665</span>' : known.dislike && taste.dislike === x[0] ? ' <span class="bm-dis">\u2715</span>' : '';
            return '<button class="btn bm-act" data-r="' + x[0] + '">' + GI(x[2], null, 18) + ' ' + x[1] + tag + '</button>';
          }).join('') + '</div><div class="muted tiny center">No wrong answers, but the right one helps most. It has its own likes too.</div>') +
        (react ? '' : '<button class="btn ghost small bm-leave" data-x="leave">Not now</button>') + '</div>';
    }
    function react(r) {
      var m = mood.m, pts = r === m.best ? 3 : r === m.ok ? 2 : 1, extra = '';
      a.taste = a.taste || {};
      if (r === taste.like) { pts += 1; if (!a.taste.like) { a.taste.like = 1; extra = ' You get the feeling ' + name + ' really loves ' + BOND_ACT_NAME[r] + '.'; } else extra = ' It always perks up at this.'; }
      else if (r === taste.dislike) { pts = Math.max(0, pts - 1); if (!a.taste.dislike) { a.taste.dislike = 1; extra = ' It seems ' + name + ' isn\u2019t keen on ' + BOND_ACT_NAME[r] + '. Good to know.'; } }
      score += pts; picks.push(pts);
      var good = { play: name + ' pounces into the game and won\u2019t let you stop.', feed: name + ' eats from your hand and sits a little closer afterwards.', groom: name + ' leans into your hand and goes very still, eyes half shut.', train: name + ' throws itself into the drill and comes back beaming.', calm: 'You sit together without a word. ' + name + ' relaxes against you.' };
      var meh = { play: name + ' joins in for a bit, then wanders off to do its own thing.', feed: name + ' takes the snack politely, though it wasn\u2019t really what it wanted.', groom: name + ' puts up with it, but keeps glancing elsewhere.', train: name + ' goes through the motions, a little half-hearted.', calm: name + ' sits with you for a while, fidgeting now and then.' };
      var text = (pts >= 3 ? good[r] : pts >= 2 ? meh[r] : name + ' gives you a puzzled look. Not quite what it needed, but it appreciates the company.') + extra;
      return { text: text, anim: pts >= 3 ? 'bm-happy' : pts >= 2 ? 'bm-still' : 'bm-tilt' };
    }
    function show(rx) {
      o.querySelector('.modal').innerHTML = view(rx); wireUp(rx);
    }
    function finish() {
      var r = E.bondPlay(S, id, Math.min(10, score)); save();
      var a2 = S.allies[id], tl = bondTasteLine(id);
      o.querySelector('.modal').innerHTML = '<div class="panel bondg"><div class="ptitle">Bond</div><div class="bg-spirit bm-happy">' + spiritImg(id, F.art != null ? F.art : F.idx, 2.4) + '</div>' +
        '<div class="center"><div class="big pink">' + (score >= 9 ? 'IN TUNE' : score >= 6 ? 'CLOSER' : 'A GOOD START') + '</div>+' + (r ? r.gain : 0) + ' bond<br>' +
        (r && r.up ? '<b class="pink">Bond rose to ' + a2.bond + '!</b><br>' : '') + 'Bond ' + (a2.bond || 0) + '/' + E.MAX_BOND + ((a2.bond || 0) ? ' \u00B7 ' + E.bondText(id, a2.bond) + ' when summoned' : '') +
        (tl ? '<div class="small muted" style="margin-top:6px">' + esc(name) + ' ' + esc(tl) + '.</div>' : '') + '</div>' +
        '<button class="btn block" data-x="ok" style="margin-top:12px">Done</button></div>';
      o.querySelector('[data-x=ok]').onclick = function () { closeModal(o); render(); if (after) after(); };
      buzz(r && r.up ? 120 : 40);
    }
    function wireUp(rx) {
      if (rx) { o.querySelector('[data-x=next]').onclick = function () { round++; if (round >= 3) return finish(); mood = pickMood(); show(null); }; return; }
      Array.prototype.forEach.call(o.querySelectorAll('[data-r]'), function (b) { b.onclick = function () { show(react(b.getAttribute('data-r'))); }; });
      var lv = o.querySelector('[data-x=leave]'); if (lv) lv.onclick = function () { closeModal(o); if (after) after(); };
    }
    mood = pickMood();
    o = openModal(view(null), { sticky: true });
    wireUp(null);
  }
  function floatTagAt(el, text, cls) {
    var d = document.createElement('div'); d.className = 'bg-tag ' + cls; d.textContent = text; el.appendChild(d);
    setTimeout(function () { d.remove(); }, 700);
  }

  // ---------- SYSTEM ----------
  VIEWS.system = function () {
    var st = S.settings;
    var allowed = true; try { allowed = Native ? Native.notificationsAllowed() : true; } catch (e) { }
    var h = '<div class="view-title">System</div>';
    h += livePanel();
    h += '<div class="panel"><div class="ptitle">Orders from Claude<small>Claude adds, edits and removes your quests</small></div>' +
      '<div class="howto muted"><ol><li>Ask Claude in chat to add, change or remove quests.</li><li>Claude replies with an order code. Tap its <b>Copy</b> button.</li>' +
      '<li>Open Ascend. It spots the order and asks you to apply it. Or tap <b>Receive orders</b> below.</li></ol></div>' +
      '<div class="btns"><button class="btn" data-act="recv">Receive orders</button><button class="btn ghost" data-act="paste">Paste by hand</button></div>' +
      '<div class="row" style="margin-top:12px"><div class="muted" style="flex:1">Check for orders automatically when I open the app</div><button class="toggle ' + (st.autoClip !== false ? 'on' : '') + '" data-act="autoclip"></button></div>' +
      '<hr class="sep"><div class="muted">So Claude knows your current list, send it a report. This copies your quests, then paste them into the chat.</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn ghost" data-act="report">Copy report for Claude</button></div></div>';
    var tu = S.tut || {}, tseen = Object.keys(tu.seen || {}).length, stt = S.settings;
    h += '<div class="panel"><div class="ptitle">Sound</div>' +
      '<div class="row" style="margin-bottom:8px"><div style="flex:1"><b>Mute all</b><div class="small muted">Silences music and sound effects. The speaker at the top does the same.</div></div><button class="toggle ' + (stt.mute ? 'on' : '') + '" data-act="mutetog"></button></div>' +
      '<div class="row"><div style="flex:1">Music</div><button class="toggle ' + (stt.music !== false ? 'on' : '') + '" data-act="sndtog" data-arg="music"></button></div>' +
      '<div class="row" style="margin-top:8px"><div style="flex:1">Sound effects</div><button class="toggle ' + (stt.sfx !== false ? 'on' : '') + '" data-act="sndtog" data-arg="sfx"></button></div>' +
      '<div class="row" style="margin-top:8px"><div style="flex:1">Music volume</div><button class="btn small ghost" data-act="voltog" data-arg="musicVol">' + VOL_NAMES[stt.musicVol == null ? 1 : stt.musicVol] + '</button></div>' +
      '<div class="row" style="margin-top:8px"><div style="flex:1">Effects volume</div><button class="btn small ghost" data-act="voltog" data-arg="sfxVol">' + VOL_NAMES[stt.sfxVol == null ? 1 : stt.sfxVol] + '</button></div>' +
      '<div class="row" style="margin-top:8px"><div style="flex:1">Vibration</div><button class="toggle ' + (stt.vibe !== false ? 'on' : '') + '" data-act="sndtog" data-arg="vibe"></button></div>' +
      '<div class="row" style="margin-top:8px"><div style="flex:1">Timed strikes<div class="small muted">Tap as the ring closes when you attack or use a skill. A perfect tap hits 10% harder.</div></div><button class="toggle ' + (stt.timed !== false ? 'on' : '') + '" data-act="sndtog" data-arg="timed"></button></div></div>';
    h += '<div class="panel"><div class="ptitle">You</div><div class="row"><div style="flex:1"><div class="muted small">Your name</div><b>' + esc(S.player.name) + '</b></div><button class="btn small" data-act="rename">Change</button></div>' +
      '<hr class="sep"><div class="row"><div style="flex:1">Show tutorials<div class="muted small">Short guides that play once, the first time you open each part of the game. ' + tseen + ' of ' + Object.keys(TUT).length + ' seen.</div></div><button class="toggle ' + (tu.off ? '' : 'on') + '" data-act="tuttog"></button></div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn ghost small" data-act="tutreset">Replay all tutorials</button><button class="btn ghost small" data-act="replayopening">Replay the opening</button></div></div>';
    h += '<div class="panel"><div class="ptitle">Reminders</div>' +
      '<div class="row"><div style="flex:1">Remind me about open quests</div><button class="toggle ' + (st.notifOn ? 'on' : '') + '" data-act="notif"></button></div>' +
      (!allowed ? '<div class="red" style="margin-top:8px;font-size:13px">Notifications are blocked for Ascend. <a style="color:var(--glow2)" data-act="askperm">Allow them</a></div>' : '') +
      '<div class="field" style="margin-top:12px"><label>Every</label><div class="seg">' + [2, 3, 4, 6, 8].map(function (n) {
        return '<button class="' + (st.hours === n ? 'on' : '') + '" data-act="hours" data-arg="' + n + '">' + n + 'h</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>New day starts at</label><div class="row"><select id="rh">' + hourOpts(st.resetHour | 0) + '</select><span class="muted small">Your quest list, streak and daily reward reset at this time.</span></div></div>' +
      '<div class="field"><label>Quiet hours (no reminders)</label><div class="row"><select id="qs">' + hourOpts(st.quietStart) + '</select><span>to</span><select id="qe">' + hourOpts(st.quietEnd) + '</select></div></div>' +
      '<div class="muted">Android may shift the exact time a little to save battery. Reminders only come when quests are still open.</div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn ghost small" data-act="testnotif">Send a test reminder</button></div></div>';
    h += '<div class="panel"><div class="ptitle">Quest Notes</div><div class="row"><div style="flex:1">Offer a one-line note on finished quests<div class="muted small">Optional. A note adds a little to Tonight\u2019s Charge. Notes stay on this phone and are cleared after 14 days.</div></div><button class="toggle ' + (S.settings.proofs !== false ? 'on' : '') + '" data-act="sndtog" data-arg="proofs"></button></div></div>';
    h += '<div class="panel"><div class="ptitle">System Log</div><div class="log">' + (S.log.length ? S.log.slice(0, 60).map(function (l) {
      return '<div><time>' + fmtTime(l.t) + '</time>' + esc(l.m) + '</div>'; }).join('') : '<div class="muted">Empty</div>') + '</div></div>';
    if (window.ASCEND_WEB) h += '<div class="panel"><div class="ptitle">Save Data</div><div class="muted">Your progress lives in this browser. Clearing Safari\u2019s website data erases it, so back it up to Files.</div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn small" data-act="backupfile">Back up now</button><button class="btn small ghost" data-act="restorefile">Load a backup</button></div>' +
      '<div class="muted small" style="margin-top:4px">' + (S.lastBackupAt ? 'Last backup: ' + esc(new Date(S.lastBackupAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '.' : 'No backup yet.') + ' On iPhone: tap Back up now, then Save to Files, keep the name ' + WEB_BACKUP_NAME + ' and tap Replace, so the new backup takes the place of the old one.</div>' +
      '<div class="field" style="margin-top:8px"><label>Remind me to back up</label><select id="bk-every" data-act="backupevery">' + BACKUP_EVERY.map(function (o) { return '<option value="' + o.h + '"' + (o.h === backupHours() ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div>';
    else h += '<div class="panel"><div class="ptitle">Save Data</div><div class="muted">Your progress is saved on this phone. Copy a backup to keep it safe, or move it to a new phone.</div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn small" data-act="backupfile">Save to a file</button><button class="btn small ghost" data-act="restorefile">Load from a file</button></div>' +
      '<div class="muted small" style="margin-top:4px">' + (S.lastBackup ? 'Last saved to a file: ' + esc(S.lastBackup) + '.' : 'Not saved to a file yet.') + ' Keep the file in Drive or Downloads so a new phone or a reinstall can load it.</div>';
    h += '' +
      '<div class="btns" style="margin-top:8px"><button class="btn ghost small" data-act="backup">Copy backup</button><button class="btn ghost small" data-act="restore">Paste a backup</button></div>' +
      (prefreshInfo() ? '<div class="btns" style="margin-top:8px"><button class="btn ghost small" data-act="prefreshback">Bring back my save from before Start fresh</button></div>' : '') +
      '<div class="btns" style="margin-top:8px"><button class="btn danger small" data-act="reset">Start fresh</button></div>' +
      '<div class="muted center" style="margin-top:12px;font-size:11px">Ascend v8.4 \u00B7 an original app made with Claude</div>' +
      '<div class="muted center" style="margin-top:6px;font-size:10.5px;line-height:1.5">Creature and interface icons from game-icons.net by Lorc, Delapouite and contributors (CC BY 3.0), recoloured with effects added. Fonts: Rajdhani and Inter (SIL Open Font License). Painted Mythos art (Brasko, Vixi, Owlu, Nylu, Rhenni, Zippi lines) made for Ascend with Canva\u2019s AI image tool.</div></div>';
    return h;
  };
  function fmtHour(ms) { var d = new Date(ms), hh = d.getHours(); return (hh % 12 || 12) + (hh < 12 ? ' AM' : ' PM'); }
  function hourOpts(sel) {
    var o = '';
    for (var i = 0; i < 24; i++) {
      var lbl = (i % 12 === 0 ? 12 : i % 12) + (i < 12 ? ' AM' : ' PM');
      o += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + lbl + '</option>';
    }
    return o;
  }
  var _renderSys = VIEWS.system;
  VIEWS.system = function () { setTimeout(bindQuiet, 0); return _renderSys(); };
  function bindQuiet() {
    var be = $('#bk-every'); if (be) be.onchange = function () { ACTIONS.backupevery(); };
    var qs = $('#qs'), qe = $('#qe');
    if (!qs || !qe) return;
    qs.onchange = qe.onchange = function () {
      S.settings.quietStart = +qs.value; S.settings.quietEnd = +qe.value; save(); pushSettings(); toast('Quiet hours saved');
    };
    var rh = $('#rh');
    if (rh) rh.onchange = function () {
      var nh = +rh.value, oldKey = E.dayKey();
      E.setResetHour(nh);
      var newKey = E.dayKey();
      // keep today's progress when the change moves the day name
      if (newKey !== oldKey && S.lastDay === oldKey) {
        S.quests.forEach(function (q) { if (q.lastDone === oldKey) q.lastDone = newKey; });
        if (S.bonusDay === oldKey) S.bonusDay = newKey;
        S.lastDay = newKey;
      }
      S.settings.resetHour = nh; save(); pushSettings(); toast('Your new day now starts at ' + rh.options[rh.selectedIndex].text);
    };
  }
  ACTIONS.notif = function () {
    S.settings.notifOn = !S.settings.notifOn; save(); pushSettings();
    if (S.settings.notifOn) ensurePermission();
    render();
  };
  ACTIONS.autoclip = function () { S.settings.autoClip = S.settings.autoClip === false; save(); render(); };
  ACTIONS.hours = function (n) { S.settings.hours = +n; save(); pushSettings(); render(); toast('Reminders every ' + n + ' hours'); };
  ACTIONS.askperm = function () { ensurePermission(true); };
  ACTIONS.testnotif = function () {
    ensurePermission();
    try { if (Native) { Native.testNotification(); toast('Test reminder sent'); } else toast('Reminders work in the Android app'); } catch (e) { }
  };
  function ensurePermission(force) {
    try {
      if (Native && !Native.notificationsAllowed()) Native.requestNotificationPermission();
      else if (force) toast('Notifications are already allowed');
    } catch (e) { }
  }
  ACTIONS.report = function () {
    copyText('Here is my Ascend quest list:\n' + E.exportReport(S));
    toast('Report copied. Paste it into your chat with Claude.');
  };
  ACTIONS.recv = function () {
    var t = readClip();
    var o = E.parseOrders(t);
    if (!o) { toast('No Claude order found on the clipboard. Copy it first, or paste by hand.'); return; }
    showOrders(o, t);
  };
  ACTIONS.paste = function () {
    var m = openModal('<div class="panel"><div class="ptitle">Paste Orders</div><div class="field"><textarea id="ord" placeholder=\'{"ascend":1,"ops":[...]}\'></textarea></div>' +
      '<div class="btns"><button class="btn" data-x="go">Read orders</button></div></div>', { top: true });
    m.querySelector('[data-x=go]').onclick = function () {
      var t = m.querySelector('#ord').value; var o = E.parseOrders(t);
      if (!o) { toast('That doesn\'t look like a Claude order.'); return; }
      closeModal(m); showOrders(o, t);
    };
  };

  function showOrders(orders, raw) {
    var plan = E.runOrders(S, orders, false);
    var good = plan.filter(function (p) { return p.ok; }).length;
    var h = '<div class="panel"><div class="ptitle">Orders Received<small>From Claude</small></div>' +
      (orders.note ? '<div class="center muted" style="margin-bottom:8px">' + esc(orders.note) + '</div>' : '') +
      plan.map(function (p) {
        return '<div class="order-line' + (p.ok ? '' : ' bad') + '"><span class="op op-' + p.op + '">' + esc(p.op.toUpperCase()) + '</span>' + esc(p.label) + (p.ok ? '' : ' <span class="red">(' + esc(p.why) + ')</span>') + '</div>';
      }).join('') +
      '<div class="btns" style="margin-top:14px"><button class="btn ghost" data-x="no">Ignore</button><button class="btn" data-x="yes"' + (good ? '' : ' disabled') + '>Apply ' + good + '</button></div></div>';
    var m = openModal(h, { top: true, sticky: true });
    var hsh = hashStr(raw || JSON.stringify(orders));
    m.querySelector('[data-x=no]').onclick = function () { S.lastOrderHash = hsh; save(); closeModal(m); };
    m.querySelector('[data-x=yes]').onclick = function () {
      E.runOrders(S, orders, true);
      S.lastOrderHash = hsh; save(); closeModal(m); render();
      try { if (Native) Native.clearClipboard(); } catch (e) { }
      sysMsg('System', 'QUESTS UPDATED', good + ' order' + (good === 1 ? '' : 's') + ' from Claude applied.' +
        (S.live && S.live.repo && !hasToken() ? '<br><br>Live link set to <b>' + esc(S.live.repo) + '</b>. Open System and paste your access key to finish.' : ''));
      if (S.live && S.live.repo && !hasToken()) { ui.tab = 'system'; render(); }
    };
  }

  ACTIONS.backup = function () { copyText(JSON.stringify({ ascendBackup: 1, state: S })); toast('Backup copied. Keep it somewhere safe.'); };
  function applyBackup(o) {
    while (modalStack.length) closeModal(); // v5.6.1: also when loaded from the first screen of a new game
    ui.starterOpen = false; ui.battle = null;
    S = E.migrate(o.state); E.hooks.ensure(S); save(); pushSettings(); render(); toast('Backup restored');
  }
  // v5.6.1 web copy: one backup file, always named the same, that replaces the last one in Files.
  // Safari only lets a page save a file when you tap, so the game reminds you and does the rest in one tap.
  var WEB_BACKUP_NAME = 'Ascend-autosave.json';
  var BACKUP_EVERY = [{ h: 2, t: 'Every 2 hours of play' }, { h: 6, t: 'Every 6 hours' }, { h: 12, t: 'Every 12 hours' }, { h: 24, t: 'Once a day' }, { h: 0, t: 'Never remind me' }];
  function backupText() { return JSON.stringify({ ascendBackup: 1, app: 'Ascend', version: '5.6.1', saved: new Date().toISOString(), state: S }); }
  function backupDone() { S.lastBackup = E.dayKey(); S.lastBackupAt = Date.now(); save(); hideBackupBar(); if (ui.tab === 'system') render(); toast('Backup saved'); sfx('coin'); }
  function downloadBackup(text) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = WEB_BACKUP_NAME;
    document.body.appendChild(a); a.click(); setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) { } }, 4000);
    backupDone();
  }
  function webBackup() {
    var text = backupText(), file = null;
    try { file = new File([text], WEB_BACKUP_NAME, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.share) {
      var ok = false; try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
      if (ok) {
        navigator.share({ files: [file], title: 'Ascend backup' }).then(backupDone, function (e) {
          if (e && e.name === 'AbortError') toast('Backup not saved. Tap Back up again when you\u2019re ready.'); else downloadBackup(text);
        });
        return;
      }
    }
    downloadBackup(text);
  }
  function webRestore() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.style.display = 'none';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { window.onBackupFile(String(rd.result || '')); }; rd.readAsText(f);
      setTimeout(function () { try { inp.remove(); } catch (e) { } }, 1000);
    };
    document.body.appendChild(inp); inp.click();
  }
  function backupHours() { var h = S.settings && S.settings.backupEvery; return h === undefined || h === null ? 6 : +h; }
  function backupDue() {
    if (!window.ASCEND_WEB || !S || S.needStarter || (S.openingDone !== undefined && S.openingDone !== true)) return false;
    var h = backupHours(); if (!h) return false;
    if (ui.battle || modalStack.length || ui.starterOpen) return false;
    var now = Date.now(), last = S.lastBackupAt || S.webStart || 0;
    if (!S.webStart) { S.webStart = now; save(); return false; }
    if (ui.backupSnooze && now < ui.backupSnooze) return false;
    return now - last >= h * 3600000;
  }
  function hideBackupBar() { var x = document.getElementById('bkbar'); if (x) x.remove(); }
  function backupCheck() {
    if (!backupDue()) return;
    if (document.getElementById('bkbar')) return;
    var bar = document.createElement('div'); bar.id = 'bkbar';
    bar.innerHTML = '<span>Time to back up your save. It replaces your last backup file.</span><button class="btn small" data-x="go">Back up</button><button class="btn ghost small" data-x="later">Later</button>';
    document.body.appendChild(bar);
    bar.querySelector('[data-x=go]').onclick = function () { webBackup(); };
    bar.querySelector('[data-x=later]').onclick = function () { ui.backupSnooze = Date.now() + 3600000; hideBackupBar(); };
  }
  if (window.ASCEND_WEB) setInterval(function () { try { backupCheck(); } catch (e) { } }, 30000);
  ACTIONS.backupevery = function () {
    var el = document.getElementById('bk-every'); if (!el) return;
    S.settings.backupEvery = +el.value; save(); toast(+el.value ? 'Backup reminder set' : 'Backup reminders off');
  };
  ACTIONS.backupfile = function () {
    if (!(Native && typeof Native.exportFile === 'function') && window.ASCEND_WEB) { webBackup(); return; }
    var name = 'Ascend-backup-' + E.dayKey() + '.json';
    var text = JSON.stringify({ ascendBackup: 1, app: 'Ascend', version: '4.3', saved: new Date().toISOString(), state: S });
    if (Native && typeof Native.exportFile === 'function') { ui.pendingBackupDay = E.dayKey(); Native.exportFile(name, text); }
    else { copyText(text); toast('This phone can\u2019t save files from Ascend, so the backup was copied instead.'); }
  };
  window.onBackupSaved = function (st) {
    if (st === 'ok') { S.lastBackup = ui.pendingBackupDay || E.dayKey(); save(); if (ui.tab === 'system') render(); toast('Backup saved'); sfx('coin'); }
    else if (st === 'error') toast('The backup couldn\u2019t be saved there. Try another folder.');
  };
  ACTIONS.restorefile = function () {
    if (Native && typeof Native.importFile === 'function') Native.importFile();
    else if (window.ASCEND_WEB) webRestore();
    else ACTIONS.restore();
  };
  window.onBackupFile = function (text) {
    if (!text) return;
    var o = null; try { o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { }
    if (!o || !o.ascendBackup || !o.state || !o.state.player) { toast('That file isn\u2019t an Ascend backup.'); return; }
    var sp = o.state.player;
    confirmBox('Load this backup? ' + esc(sp.name || 'Hunter') + ', Lv ' + (sp.level | 0) + (o.saved ? ', saved ' + esc(String(o.saved).slice(0, 10)) : '') + '. It replaces everything on this phone.', 'Load backup', function () { applyBackup(o); }, true);
  };
  ACTIONS.restore = function () {
    var m = openModal('<div class="panel"><div class="ptitle">Restore Backup</div><div class="muted">This replaces everything on this phone.</div><div class="field" style="margin-top:8px"><textarea id="bk"></textarea></div>' +
      '<div class="btns"><button class="btn danger" data-x="go">Restore</button></div></div>', { top: true });
    m.querySelector('[data-x=go]').onclick = function () {
      try {
        var t = m.querySelector('#bk').value.trim(); var o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
        if (!o.ascendBackup || !o.state) throw new Error('x');
        S = E.migrate(o.state); E.hooks.ensure(S); save(); pushSettings(); closeModal(m); render(); toast('Backup restored');
      } catch (e) { toast('That isn\'t a valid Ascend backup.'); }
    };
  };
  // v7.8.1: Start fresh is one tap. The whole save is backed up on this phone first (and can be brought back from
  // Save Data); real quests stay with their reminders, timers and streaks, only tonight's checkmarks are cleared;
  // settings and the live-sync link stay; the game starts over on a newly grown world map.
  var PREFRESH_KEY = 'ascend_prefresh';
  function prefreshInfo() { try { var t = localStorage.getItem(PREFRESH_KEY); if (!t) return null; var o = JSON.parse(t); return o && o.state ? o : null; } catch (e) { return null; } }
  ACTIONS.reset = function () {
    var nq = (S.quests || []).length, lv = E._i.plv(S), nm = Object.keys(S.allies || {}).length;
    var o = openModal('<div class="panel fresh"><div class="ptitle">Start Fresh<small>A new game on a new world map</small></div>' +
      '<div class="fr-cols"><div class="fr-col"><div class="fr-h">Starts over</div><ul><li>Level ' + E.showLv(lv) + ', class, stats and gear</li><li>' + nm + ' Mythos, crystals and items</li><li>Story, guild, errands and side quests</li><li>The world map: a new one is grown for you</li></ul></div>' +
      '<div class="fr-col keep"><div class="fr-h">Stays</div><ul><li>Your ' + nq + ' real quest' + (nq === 1 ? '' : 's') + ', with reminders, timers and days</li><li>Each quest\u2019s streak</li><li>Your daily streak' + ((S.player.streak | 0) ? ' (' + (S.player.streak | 0) + ' day' + ((S.player.streak | 0) === 1 ? '' : 's') + ')' : '') + ' and streak shields</li><li>Step and habit history</li><li>Settings, sound and battle options</li><li>Your live link' + (S.live && S.live.repo ? ' (Claude and the watch stay connected)' : '') + '</li></ul></div></div>' +
      '<p class="small">Tonight\u2019s checkmarks are cleared, so you can finish your quests again in the new game. Your current save is backed up on this phone first, and Save Data can bring it back.</p>' +
      '<div class="btns"><button class="btn ghost" data-x="no">Cancel</button><button class="btn danger" data-x="yes">Start fresh</button></div></div>', { top: true });
    o.querySelector('[data-x=no]').onclick = function () { closeModal(o); };
    o.querySelector('[data-x=yes]').onclick = function () {
      var btn = o.querySelector('[data-x=yes]'); if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Growing a new world\u2026';
      setTimeout(freshNow, 40);
    };
    function freshNow() {
      var ok = true;
      try { localStorage.setItem(PREFRESH_KEY, JSON.stringify({ saved: new Date().toISOString(), lv: lv, state: S })); } catch (e) { ok = false; }
      if (!ok) { closeModal(o); toast('There was no room to back up this save, so nothing was changed. Save it to a file first.'); return; }
      var keepLive = S.live || null, rh = S.settings.resetHour | 0, keepSet = JSON.parse(JSON.stringify(S.settings || {}));
      var keepQ = JSON.parse(JSON.stringify(S.quests || [])), keepSeq = S.seq, keepDay = S.lastDay;
      // the daily streak, its shields and the step and habit history stay too
      var today = E.dayKey(), P0 = S.player || {};
      var keepStreak = { streak: P0.streak | 0, best: P0.bestStreak | 0, shields: P0.shields | 0, bonusDay: S.bonusDay || '' };
      if (keepStreak.bonusDay === today) { keepStreak.streak = Math.max(0, keepStreak.streak - 1); keepStreak.bonusDay = keepStreak.streak ? E.addDays(today, -1) : ''; } // tonight's checks are cleared: finishing again gives the same streak back
      var keepHist = { hist: S.hist ? JSON.parse(JSON.stringify(S.hist)) : null, histStart: S.histStart || '', stepLog: S.stepLog ? JSON.parse(JSON.stringify(S.stepLog)) : null, wbStart: S.wbStart || '', wbBeat: S.wbBeat ? JSON.parse(JSON.stringify(S.wbBeat)) : null };
      keepQ.forEach(function (q) { q.lastDone = ''; if (q.type === 'once') q.done = false; q.timerEnd = 0; delete q.proofDay; delete q.undo; });
      S = E.newState();
      S.quests = keepQ; if (keepSeq > S.seq) S.seq = keepSeq; S.lastDay = keepDay || S.lastDay;
      S.player.streak = keepStreak.streak; S.player.bestStreak = Math.max(keepStreak.best, keepStreak.streak); S.player.shields = keepStreak.shields; S.bonusDay = keepStreak.bonusDay;
      if (keepHist.hist) S.hist = keepHist.hist; if (keepHist.histStart) S.histStart = keepHist.histStart;
      if (keepHist.stepLog) S.stepLog = keepHist.stepLog; // today's step milestones stay counted, so they are not paid twice
      if (keepHist.wbStart) S.wbStart = keepHist.wbStart; if (keepHist.wbBeat) S.wbBeat = keepHist.wbBeat;
      Object.keys(keepSet).forEach(function (k) { S.settings[k] = keepSet[k]; });
      if (keepLive) S.live = keepLive;
      S.settings.resetHour = rh; E.setResetHour(rh);
      E.hooks.ensure(S); if (E.worldEnsure) E.worldEnsure(S); save(); pushSettings(); closeModal(o);
      ui.tab = 'quests'; ui.battle = null; render(); toast('A new beginning');
    }
  };
  ACTIONS.prefreshback = function () {
    var b = prefreshInfo(); if (!b) { toast('No save from before a fresh start is kept.'); return; }
    confirmBox('Bring back the save from before your fresh start (' + new Date(b.saved).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ', Lv ' + E.showLv(b.lv || 1) + ')? The game you have now is replaced.', 'Bring it back', function () {
      try { S = E.migrate(b.state); E.hooks.ensure(S); save(); pushSettings(); render(); toast('Your old save is back'); } catch (e) { toast('That backup could not be loaded.'); }
    });
  };
  function fmtHourNum(hh) { return (hh % 12 || 12) + (hh < 12 ? ' AM' : ' PM'); }

  // ---------- v5.5: the opening. A new game starts in the Veyl guild hall with the Guild Master ----------
  function aldricWho() {
    return { id: 'aldric', name: 'Grandmaster Aldric Vane', color: '#7fb2ff', face: townFaceUrl('veyl', 'aldric'), place: 'Lantern Guild Hall \u00B7 Veyl Harbor', bg: artUrl('map/in_guild_t0.webp') };
  }
  // ---------- v7.1: cinematic cutscenes ----------
  // A shot list played like a short film: letterbox bars, a slow camera move over each backdrop, crossfades,
  // the speaker sliding in, subtitles that type out and wait for a tap (v7.6.1). Tap to show the whole line, tap again for the next, Skip to leave.
  function playCinema(shots, opts, onDone) {
    opts = opts || {};
    var root = document.createElement('div'); root.className = 'cine';
    root.innerHTML = '<div class="cine-bg a"></div><div class="cine-bg b"></div><div class="cine-shade"></div><div class="cine-fx"></div><div class="cine-flash"></div>' +
      '<div class="cine-who left"><img alt=""></div><div class="cine-who right"><img alt=""></div><div class="cine-art"><img alt=""></div><div class="cine-light"></div>' +
      '<div class="cine-bar top"></div><div class="cine-bar bot"></div>' +
      '<div class="cine-title"></div>' +
      '<div class="cine-sub"><div class="cine-name"></div><div class="cine-text"></div><div class="cine-tap">Tap \u25BC</div></div>' +
      '<div class="cine-top"><span class="cine-place"></span><button class="cine-skip" data-c="skip">Skip \u25B8\u25B8</button></div>' +
      '<div class="cine-prog"><i></i></div>';
    document.body.appendChild(root);
    var bgs = [root.querySelector('.cine-bg.a'), root.querySelector('.cine-bg.b')], front = 0, i = -1, typing = null, adv = null, full = '', done = false, shotAt = 0;
    var fx = root.querySelector('.cine-fx'), flash = root.querySelector('.cine-flash'), sub = root.querySelector('.cine-sub'), nameEl = root.querySelector('.cine-name'), textEl = root.querySelector('.cine-text');
    var whoL = root.querySelector('.cine-who.left'), whoR = root.querySelector('.cine-who.right'), titleEl = root.querySelector('.cine-title'), placeEl = root.querySelector('.cine-place'), prog = root.querySelector('.cine-prog i');
    var CAM = { in: ['scale(1.04)', 'scale(1.22)'], out: ['scale(1.24)', 'scale(1.04)'], left: ['scale(1.16) translateX(4%)', 'scale(1.16) translateX(-4%)'], right: ['scale(1.16) translateX(-4%)', 'scale(1.16) translateX(4%)'],
      up: ['scale(1.16) translateY(4%)', 'scale(1.16) translateY(-4%)'], down: ['scale(1.16) translateY(-4%)', 'scale(1.16) translateY(4%)'], still: ['scale(1.08)', 'scale(1.1)'] };
    setTimeout(function () { root.classList.add('on'); }, 20);
    function particles(kind) {
      fx.innerHTML = ''; fx.className = 'cine-fx ' + (kind || '');
      if (!kind || kind === 'flash') return;
      var n = kind === 'rain' ? 60 : kind === 'sparks' ? 26 : 34, h = '';
      for (var k = 0; k < n; k++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:-' + (Math.random() * 6).toFixed(2) + 's;animation-duration:' + (3 + Math.random() * 5).toFixed(2) + 's;--s:' + (0.5 + Math.random()).toFixed(2) + '"></i>';
      fx.innerHTML = h;
    }
    function finish() {
      if (done) return; done = true;
      clearInterval(typing); clearTimeout(adv);
      root.classList.remove('on'); root.classList.add('off');
      setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); if (onDone) onDone(); }, 450);
    }
    function next() {
      clearInterval(typing); typing = null; clearTimeout(adv);
      i++; if (i >= shots.length) return finish();
      var sh = shots[i], prev = shots[i - 1];
      prog.style.width = Math.round((i + 1) / shots.length * 100) + '%';
      if (sh.place) placeEl.textContent = sh.place;
      var len = (sh.t || '').length, dur = Math.max(4200, len * 55 + 2600);
      // backdrop: crossfade when it changes, and always a slow camera move
      if (!prev || prev.bg !== sh.bg || sh.cut) {
        var nb = bgs[1 - front], ob = bgs[front];
        nb.style.transition = 'none'; nb.style.backgroundImage = 'url("' + sh.bg + '")'; nb.style.backgroundPosition = sh.pos || 'center';
        var c = CAM[sh.cam || 'in'] || CAM.in; nb.style.transform = c[0]; nb.style.opacity = '0';
        void nb.offsetWidth;
        nb.style.transition = 'opacity 1.1s ease, transform ' + (dur / 1000 + 1.5) + 's linear'; nb.style.opacity = '1'; nb.style.transform = c[1];
        ob.style.opacity = '0'; front = 1 - front;
      } else {
        var cb = bgs[front], c2 = CAM[sh.cam || 'still'] || CAM.still; cb.style.transition = 'transform ' + (dur / 1000 + 1.5) + 's linear'; cb.style.transform = c2[1];
      }
      root.style.setProperty('--tint', sh.tint || 'rgba(4,6,14,.35)');
      particles(sh.fx);
      if (sh.fx === 'flash' || sh.flash) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); try { sfx('gate'); } catch (e) { } buzz([60, 40, 120]); }
      if (sh.sound) try { sfx(sh.sound); } catch (e) { }
      // v7.6: a Mythos can rise into the middle of the shot
      var artEl = root.querySelector('.cine-art');
      if (sh.art) {
        var ai = artEl.querySelector('img'); ai.onerror = function () { artEl.classList.remove('in'); }; if (ai.getAttribute('src') !== sh.art) ai.src = sh.art;
        // v7.6 review: staging. at = where the Mythos stands (far, high, low, left, right, close), sil = only its shape shows,
        // from = where it moves in from (below, above, far), so each scene can reveal its Mythos its own way
        var wasIn = artEl.classList.contains('in'), pos = 'at-' + (sh.at || 'mid');
        var setPos = function () { artEl.className = 'cine-art in ' + pos + (sh.sil ? ' sil' : '') + (sh.move ? ' mv-' + sh.move : ''); };
        if (!wasIn && sh.from) { artEl.style.transition = 'none'; artEl.className = 'cine-art in from-' + sh.from + (sh.sil ? ' sil' : ''); artEl.style.opacity = '0'; void artEl.offsetWidth; artEl.style.transition = ''; artEl.style.opacity = ''; }
        if (!wasIn && sh.from) setTimeout(setPos, 40); else setPos();
      } else artEl.className = 'cine-art';
      // light and colour grade: weather and time of day change from beat to beat
      var lt = root.querySelector('.cine-light'); lt.className = 'cine-light' + (sh.light ? ' l-' + sh.light : '');
      root.setAttribute('data-grade', sh.grade || '');
      if (sh.shake) { root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); buzz([40, 30, 40]); }
      // the speaker slides in on their side
      var who = sh.who || '*';
      whoL.classList.toggle('in', who === 'h'); whoR.classList.toggle('in', who === 'n');
      if (who === 'h') whoL.querySelector('img').src = opts.heroFace || heroFaceUrl();
      if (who === 'n') whoR.querySelector('img').src = sh.face || opts.npcFace || '';
      nameEl.textContent = who === 'h' ? (S.player.name || 'Hunter') : who === 'n' ? (sh.name || opts.npcName || '') : '';
      sub.className = 'cine-sub ' + (who === 'h' ? 'left' : who === 'n' ? 'right' : 'narr') + (sh.sys ? ' sys' : '');
      // chapter cards
      if (sh.title) { titleEl.innerHTML = '<small>' + esc(sh.kicker || '') + '</small>' + esc(sh.title); titleEl.classList.remove('go'); void titleEl.offsetWidth; titleEl.classList.add('go'); }
      full = (sh.t || '').replace(/\{name\}/g, S.player.name || 'Hunter');
      textEl.textContent = ''; sub.classList.toggle('hide', !full); sub.classList.remove('wait'); shotAt = Date.now();
      var k = 0;
      if (full) typing = setInterval(function () { k += 1; textEl.textContent = full.slice(0, k); if (k % 3 === 0 && full.charAt(k) !== ' ') sfx('talk'); if (k >= full.length) { clearInterval(typing); typing = null; sub.classList.add('wait'); } }, 26);
      else adv = setTimeout(next, sh.hold || 2400);
    }
    root.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-c=skip]')) { finish(); return; }
      if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; clearTimeout(adv); sub.classList.add('wait'); return; }
      // v7.6.1: a line with words waits for a tap; a tap in the first moment of a new line does nothing, so a double tap can't skip a line unread
      if (Date.now() - shotAt < 250) return;
      next();
    });
    setTimeout(next, 450);
    return { stop: finish };
  }
  function openingShots() {
    var A = aldricWho(), guild = A.bg, world = worldPicture(true), g = function (k) { return bgUrl(k); };
    var face = { face: A.face, name: A.name };
    function n(t, ex) { var o = { who: 'n', t: t, bg: guild, place: A.place }; for (var k in face) o[k] = face[k]; for (k in (ex || {})) o[k] = ex[k]; return o; }
    function h(t, ex) { var o = { who: 'h', t: t, bg: guild, place: A.place }; for (var k in (ex || {})) o[k] = ex[k]; return o; }
    function x(t, ex) { var o = { who: '*', t: t, bg: guild, place: A.place }; for (var k in (ex || {})) o[k] = ex[k]; return o; }
    return {
      talk: [
        x('', { title: 'Veyl Harbor', kicker: 'The Lantern Guild', cam: 'in', fx: 'motes', hold: 2600 }),
        x('The Lantern Guild hall smells of lamp oil and rain. At the far end, under a great brass lantern, an old man in a dark robe sets down his pen.', { cam: 'in', fx: 'motes' }),
        n('So the System sent you to my door. Come closer. My eyes are not what they were, but I know the look of someone it has marked.', { cam: 'still' }),
        h('Marked? I woke up with a voice in my head and a list of chores floating in front of my face.'),
        n('Ha! Yes, it starts small. It always does. I am Aldric Vane, Grandmaster of the Lantern Guild, and I have waited a long time for someone like you.'),
        n('Most of what crawls out of a Gate answers to nothing and no one. But a few of the creatures in there think. They choose. We call them Mythos.'),
        n('One person in many thousands is born able to reach a Mythos\u2019 heart, to bind it, fight beside it and grow with it. We call them Binders.', { fx: 'motes' }),
        h('And you think I am one of them.'),
        n('I know you are. The lantern above us has burned blue since you walked through that door. It only does that for a Binder.', { cam: 'up', tint: 'rgba(10,30,60,.35)' }),
        n('Sit down. You should know what you are walking into, and why the System chose now.')
      ],
      story: [
        x('', { bg: world, title: 'The Heart', kicker: 'Long ago', cam: 'out', fx: 'motes', tint: 'rgba(4,6,14,.25)', place: 'The land, long ago' }),
        x('Long before the Gates, the land had a heart. The first people of Aurendal built their cathedral over the place where it slept.', { bg: world, cam: 'in', fx: 'motes', place: 'The land, long ago' }),
        x('Three hundred years ago, the last kings of Aurendal tried to chain it. They wanted its power for their crowns.', { bg: g('square'), cam: 'left', place: 'Aurendal, three hundred years ago', tint: 'rgba(30,10,10,.4)' }),
        x('It would not be held. It came apart in their hands, and the night it broke, the first Gate tore open over the capital.', { bg: g('rift'), cam: 'in', fx: 'flash', place: 'Aurendal, three hundred years ago', tint: 'rgba(40,0,10,.3)' }),
        n('The city went into the sea. Veyl Harbor stands on what was left of its edge. On a calm day you can still see the cathedral spire under the water.', { bg: g('gate6'), cam: 'down', fx: 'bubbles', place: 'Under Veyl Harbor', tint: 'rgba(0,20,40,.35)' }),
        x('Fourteen lights fled into the land that night. The old songs call them the legends: one in every region, from the meadows to the Throne of Storms.', { bg: world, cam: 'right', fx: 'sparks', place: 'The fourteen regions' }),
        x('Nobody has ever found all of them. The songs never say what would happen if somebody did.', { bg: world, cam: 'out', fx: 'sparks', place: 'The fourteen regions' }),
        x('The survivors who could bind Mythos swore an oath by lantern light: no Gate left burning. They became the Lantern Guild.', { bg: g('wilds'), cam: 'left', fx: 'motes', place: 'The first Binders' }),
        x('Three weeks ago, the Gates came back. They open and close where they please now, and a Gate left burning too long breaks.', { bg: g('gate9'), cam: 'in', fx: 'embers', place: 'Three weeks ago', tint: 'rgba(30,0,40,.35)', sound: 'boss' }),
        n('Something deep below the world is stirring. I do not know if it is waking to heal or to hunt. But the System is choosing Binders again, and it chose you.', { cam: 'in', fx: 'motes' })
      ],
      pick: [
        n('That is the world you woke up in. Frightening, I know. But you will not face it alone.', { cam: 'still' }),
        n('Out in the training yard are five young Mythos the Guild has sheltered since the sky broke. None of them has chosen a Binder yet.'),
        n('Pick one. Then prove yourself to it. A Mythos will not follow someone it has not tested.'),
        x('He presses three Binding Seals into your palm. They are warm, and they hum like a held breath.', { fx: 'sparks', cam: 'in' }),
        n('Weaken it, then throw a seal. Go on. I will be watching.')
      ]
    };
  }
  ACTIONS.replayopening = function () {
    var sh = openingShots();
    playCinema(sh.talk.concat(sh.story).concat(sh.pick), { heroFace: heroFaceUrl() });
  };
  function openingSurprise(id) {
    var nm = E.allyDef(id).name;
    return [
      ['*', 'The seal flares white, and for a moment the whole hall goes quiet.'],
      ['n', 'By the old lamps... It took to you on the very first throw.'],
      ['*', 'By the hearth, Sergeant Wyll has frozen halfway through a spoonful of stew. "First throw? Grandmaster, it took me six seals and a broken wrist to bind my first."'],
      ['n', 'I remember. I set the wrist.'],
      ['n', nm + ' has not let anyone near it since the night the sky broke. And look at it now, leaning against your leg as if it has known you for years.'],
      ['h', 'Is that... unusual?'],
      ['*', 'Maren Oake, the Guild\u2019s quartermaster, leans in the doorway with her arms folded. "Unusual? I have never seen it. Not once, in thirty years."'],
      ['n', 'A bond like that usually takes months. The System chose well, it seems. Or something chose the two of you.'],
      ['n', 'Well then. Welcome to the Lantern Guild, Binder. The Gates will not wait, so neither will we. Let me tell you how to find more of them out there.']
    ];
  }
  function openingName(next) {
    var o = openModal('<div class="panel"><div class="ptitle">The System</div><p class="small">[ A NEW BINDER IS BEING RECORDED. STATE YOUR NAME. ]</p><div class="field"><input id="onm" maxlength="24" value="' + esc(S.player.name || '') + '" placeholder="Your name"></div>' +
      '<div class="btns"><button class="btn block" data-x="ok">Continue</button></div></div>', { top: true, sticky: true });
    o.querySelector('[data-x=ok]').onclick = function () {
      var v = o.querySelector('#onm').value.replace(/[<>\u0000-\u001f]/g, '').trim(); if (v) S.player.name = v.slice(0, 24);
      save(); closeModal(o); renderHeader(); next();
    };
  }
  function openingPlace() {
    var g = window.TOWNMAPS && (window.TOWNMAPS['guild@t0'] || window.TOWNMAPS['veyl:guild']);
    ui.tab = 'hunt'; ui.hview = 'map';
    var vd = window.TOWNMAPS && window.TOWNMAPS.veyl && (window.TOWNMAPS.veyl.doors || []).filter(function (d) { return d.kind === 'guild'; })[0];
    if (g) S.tw = { map: 'veyl:guild', x: g.start[0], y: Math.max(1, g.start[1] - 2), dir: 'up', back: vd ? [vd.x, vd.y + 1] : null, door: vd ? vd.ch : undefined };
    save(); render();
  }
  function openingRun() {
    S.settings.autoBattle = false;
    var tut = tutData(); tut.seen.battle = true; tut.seen.catch = true;
    openingName(function () {
      openingPlace();
      var A = aldricWho();
      var sh = openingShots();
      playCinema(sh.talk.concat(sh.story).concat(sh.pick), { npcFace: A.face, npcName: A.name }, function () { openingPick(); });
    });
  }
  function openingPick() {
    var pick = ui.starterPick || E.STARTERS[0];
    function body() {
      var h = '<div class="panel starter"><div class="ptitle">The Training Yard<small>Pick the Mythos you want to prove yourself to</small></div>' +
        '<div class="starter-row">' + E.STARTERS.map(function (id) {
          var a = E.allyDef(id);
          return '<button class="st-pick' + (id === pick ? ' on' : '') + '" data-pick="' + id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(id, 0), 56) + '<span>' + esc(a.name) + '</span>' + elBadge(a.el) + '</button>';
        }).join('') + '</div>';
      var a = E.allyDef(pick), L = loreOf(pick);
      h += '<div class="st-detail" style="--gc:' + a.color + '"><div class="evo-line">' + [0, 1, 2].map(function (f) {
        return '<div class="evo-step">' + artImg(spiritArt(pick, f), 78) + '<div class="small">' + esc(f ? E.ALLY_FORMS[pick][f].name : a.name) + '</div><div class="muted small">' + (f ? 'Lv ' + E.EVOLVE_AT[f] : 'Base') + '</div></div>';
      }).join('<div class="evo-arrow">\u25B6</div>') + '</div>' +
        '<div class="center small">' + elName(a.el) + ' \u00B7 ' + esc(a.role) + '</div>' +
        '<p class="small lore-txt">' + esc(L.lore || a.desc) + '</p>' +
        '<p class="small muted">' + esc(E.ROLE_T[a.role] ? E.ROLE_T[a.role].d[0] : '') + ' Your first Mythos gets +20% HP and +15% attack.</p></div>' +
        '<div class="btns"><button class="btn gold" data-x="go">Face ' + esc(a.name) + '</button></div></div>';
      return h;
    }
    var o = openModal(body(), { top: true, sticky: true });
    function wire() {
      Array.prototype.forEach.call(o.querySelectorAll('[data-pick]'), function (b) {
        b.onclick = function () { pick = ui.starterPick = b.getAttribute('data-pick'); o.querySelector('.modal').innerHTML = body(); wire(); };
      });
      o.querySelector('[data-x=go]').onclick = function () {
        var r = E.startOpening(S, pick); if (r.error) return toast(r.error);
        closeModal(o); S.openingDone = 'fight'; ui.starterOpen = true;
        save(); ui.battle = r.battle; ui.bsub = null; ui.target = 0; renderHeader(); renderBattle(true);
        moodMusic();
        setTimeout(function () { if (!tutData().off) tutStart('openBattle'); }, 900);
      };
    }
    wire();
  }
  function openingSealTip(b) {
    if (!b || !b.opening || b._sealTip || b.over) return;
    var e = b.enemies.filter(function (x) { return x.wildSpirit; })[0]; if (!e || e.hp / e.maxHp > 0.4) return;
    b._sealTip = true; if (tutData().off) return toast('Now throw a Binding Seal!');
    setTimeout(function () { if (!tutState) tutStart('openSeal'); }, 500);
  }
  function openingAfter(b) {
    if (S.openingDone !== 'caught' || !S.starter) {
      // it got away (you left or fell): try again
      ui.starterOpen = false; S.openingDone = 'pick'; save();
      return playScene(aldricWho(), [['n', 'Up you get. Nobody binds their first Mythos without a few bruises. Try again.']], function () { ui.starterOpen = true; openingPick(); });
    }
    openingPlace();
    var A2 = aldricWho();
    playCinema(openingSurprise(S.starter).map(function (L) { return { who: L[0], t: L[1], bg: A2.bg, place: A2.place, face: A2.face, name: A2.name, cam: L[0] === '*' ? 'in' : 'still', fx: /seal flares/.test(L[1]) ? 'sparks' : '' }; }), { npcFace: A2.face, npcName: A2.name }, function () {
      S.openingDone = true; ui.starterOpen = false; save(); render();
      sysMsg('Bond Formed', E.allyDef(S.starter).name.toUpperCase(), 'Your first Mythos fights at your side in every battle, grows with you and evolves at Lv ' + E.EVOLVE_AT[1] + ' and Lv ' + E.EVOLVE_AT[2] + '. The story continues in Journey.', 'lvl', function () {
        var goTut = function () { if (!tutData().off) setTimeout(function () { tutStart('openWild'); }, 300); };
        if (S.welcomed) return goTut();
        S.welcomed = true; S.story.seen.c0 = true; save();
        sysMsg('System', 'YOU HAVE BEEN CHOSEN', 'Your daily tasks are now <b>quests</b>.<br>Finish them to earn XP, crystals and energy.<br><br>Level up, clear Gates and bind Mythos to fight beside you.<br><br>Add your own quests with the + button on the Quests tab. Your story continues in Journey.', '', goTut);
      });
    });
  }

  // ---------- v3.1: starter spirit ----------
  function showStarter() {
    if (!S.needStarter || ui.starterOpen) return;
    if (sysOpen || sysQueue.length || modalStack.length || ui.battle) { clearTimeout(ui.starterT); ui.starterT = setTimeout(showStarter, 700); return; }
    if (!S.player.portrait) { ui.starterOpen = true; portraitModal(true, function () { ui.starterOpen = false; showStarter(); }); return; }
    if (S.openingDone !== true) { ui.starterOpen = true; if (S.openingDone === 'fight' || S.openingDone === 'pick') return openingPick(); return openingRun(); }
    ui.starterOpen = true;
    var pick = ui.starterPick || E.STARTERS[0];
    function body() {
      var h = '<div class="panel starter"><div class="ptitle">Choose Your First Mythos<small>It fights at your side in every battle</small></div>' +
        '<div class="starter-row">' + E.STARTERS.map(function (id) {
          var a = E.allyDef(id);
          return '<button class="st-pick' + (id === pick ? ' on' : '') + '" data-pick="' + id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(id, 0), 56) + '<span>' + esc(a.name) + '</span>' + elBadge(a.el) + '</button>';
        }).join('') + '</div>';
      var a = E.allyDef(pick), L = loreOf(pick);
      h += '<div class="st-detail" style="--gc:' + a.color + '"><div class="evo-line">' + [0, 1, 2].map(function (f) {
        return '<div class="evo-step">' + artImg(spiritArt(pick, f), 78) + '<div class="small">' + esc(f ? E.ALLY_FORMS[pick][f].name : a.name) + '</div><div class="muted small">' + (f ? 'Lv ' + E.EVOLVE_AT[f] : 'Base') + '</div></div>';
      }).join('<div class="evo-arrow">\u25B6</div>') + '</div>' +
        '<div class="center small">' + elName(a.el) + ' \u00B7 ' + esc(a.role) + '</div>' +
        '<p class="small lore-txt">' + esc(L.lore || a.desc) + '</p>' +
        '<p class="small muted">' + esc(E.ROLE_T[a.role] ? E.ROLE_T[a.role].d[0] : '') + ' Your first Mythos gets +20% HP and +15% attack.</p></div>' +
        '<div class="btns"><button class="btn" data-x="go">Choose ' + esc(a.name) + '</button></div></div>';
      return h;
    }
    var o = openModal(body(), { top: true, sticky: true, onClose: function () { ui.starterOpen = false; } });
    function wire() {
      Array.prototype.forEach.call(o.querySelectorAll('[data-pick]'), function (b) {
        b.onclick = function () { pick = ui.starterPick = b.getAttribute('data-pick'); o.querySelector('.modal').innerHTML = body(); wire(); };
      });
      o.querySelector('[data-x=go]').onclick = function () {
        var r = E.chooseStarter(S, pick);
        if (!r.ok) { toast(r.why); return; }
        save(); closeModal(o); render();
        sysMsg('Bond Formed', E.allyDef(pick).name.toUpperCase(), 'Your first Mythos has joined you. It starts every battle at your side, grows with you and evolves at Lv ' + E.EVOLVE_AT[1] + ' and Lv ' + E.EVOLVE_AT[2] + '. More party slots open as you level up.');
      };
    }
    wire();
  }


  // ======================================================================
  // v3.0 UI: Hunt (Gates, Rifts, Trials, Contracts, Haven), Spirits, Hero
  // ======================================================================
  var GI = function (n, c, sz, cls) { return Art3.icon(n, c, sz, cls); };
  // v3.3: painted character art for the hero (a live override at hero/hero.webp wins). Settings can switch back to the class icon.
  // v4.1: pick one of 10 portraits. "original" is the first painted hero (full-body art in battle too);
  // the other nine are bust portraits from tools/hero_painter.py, and use the class figure in battle.
  var PORTRAITS = [
    { id: 'original', name: 'Neon Rebel' }, { id: 'ashblade', name: 'Ash Blade' }, { id: 'frostmage', name: 'Frost Mage' },
    { id: 'stormrogue', name: 'Storm Rogue' }, { id: 'sunknight', name: 'Sun Knight' }, { id: 'shadowhuntress', name: 'Shadow Huntress' },
    { id: 'emberbrawler', name: 'Ember Brawler' }, { id: 'verdantranger', name: 'Verdant Ranger' }, { id: 'voidseer', name: 'Void Seer' }, { id: 'tidewarden', name: 'Tide Warden' }
  ];
  function portraitId() { var id = S.player.portrait; return PORTRAITS.some(function (x) { return x.id === id; }) ? id : 'original'; }
  function portraitUrl(id) {
    id = id || portraitId();
    if (id === 'original') return LIVE_ART['hero/face.webp'] || 'img/hero/face.webp';
    return LIVE_ART['hero/portraits/' + id + '.webp'] || 'img/hero/portraits/' + id + '.webp';
  }
  function portraitModal(first, onDone) {
    var cur = first ? (S.player.portrait || 'original') : portraitId();
    var h = '<div class="panel"><div class="ptitle">' + (first ? 'Choose Your Hunter' : 'Your Portrait') + '<small>' + (first ? 'Pick the face the System will know you by. You can change it later on Hero.' : 'Tap one to use it') + '</small></div><div class="pgrid">' +
      PORTRAITS.map(function (x) { return '<div class="pcard' + (x.id === cur ? ' sel' : '') + '" data-pp="' + x.id + '"><img src="' + portraitUrl(x.id) + '" alt=""><span>' + esc(x.name) + '</span></div>'; }).join('') +
      '</div><div class="btns"><button class="btn" data-x="ok">' + (first ? 'This is me' : 'Use this portrait') + '</button>' + (first ? '' : '<button class="btn ghost" data-x="no">Cancel</button>') + '</div>' +
      (first && window.ASCEND_WEB ? '<div class="muted small center" style="margin-top:8px">Played before? <button class="btn ghost small" data-x="load">Load a backup</button></div>' : '') + '</div>';
    var o = openModal(h, { top: true });
    var ld = o.querySelector('[data-x=load]'); if (ld) ld.onclick = function () { webRestore(); };
    Array.prototype.forEach.call(o.querySelectorAll('[data-pp]'), function (el) {
      el.onclick = function () { cur = el.getAttribute('data-pp'); Array.prototype.forEach.call(o.querySelectorAll('.pcard'), function (c) { c.classList.toggle('sel', c === el); }); };
    });
    o.querySelector('[data-x=ok]').onclick = function () {
      S.player.portrait = cur;
      save(); closeModal(o); render(); if (!first) toast('Portrait updated'); if (onDone) onDone();
    };
    var no = o.querySelector('[data-x=no]'); if (no) no.onclick = function () { closeModal(o); };
  }
  ACTIONS.portrait = function () { portraitModal(false); };
  function heroSprite() {
    if (portraitId() === 'original') return { url: LIVE_ART['hero/hero.webp'] || 'img/hero/hero.webp', w: 46, h: 46, painted: true };
    return { url: portraitUrl(), w: 46, h: 46, painted: true };
  }
  // v3.1: hand-painted spirit art made in Canva (one sheet per line, cut into three forms). Others keep the icon art.
  // The other spirits use sprites from Ascend's own sprite painter (tools/painter in the source), until Canva art replaces them.
  var CANVA_ART = { cinderpup: 1, fox: 1, snowowl: 1, werewolf: 1, frostfang: 1, sparkmouse: 1 };
  var PAINTED_ART = {"squire":1,"wisp":1,"archer":1,"colossus":1,"assassin":1,"wyrm":1,"moth":1,"stormhound":1,"salamander":1,"lumen":1,"raven":1,"frostgolem":1,"imp":1,"eel":1,"lion":1,"yeti":1,"hawk":1,"emberbeetle":1,"pyreboar":1,"flarebat":1,"kilngolem":1,"hearthfinch":1,"scorchion":1,"glaciturtle":1,"penguin":1,"mammoth":1,"walrus":1,"rimesquid":1,"frostlynx":1,"glacierstag":1,"stormram":1,"voltmantis":1,"galefly":1,"stormjelly":1,"boltbee":1,"thunderbison":1,"skyray":1,"dawnhare":1,"halohorn":1,"glimmerfly":1,"gildswan":1,"radianttiger":1,"sungargoyle":1,"glinthog":1,"solarbull":1,"shadecat":1,"cryptspider":1,"graveghost":1,"nightviper":1,"bogfrog":1,"miretroll":1,"abysscrab":1,"aurelion":1,"glaciara":1,"raijura":1,"seraphis":1,"noctyrr":1,"aeris":1};
  var LIVE_ART = {}; // v3.2: sprites downloaded through the live link override the built-in ones
  // web build: Mythos pictures come off the sheets loaded before the game started
  if (window.ASCEND_WEB && window.__MYTHOS && window.Proxy) (function () {
    var M = window.__MYTHOS;
    LIVE_ART = new Proxy(LIVE_ART, { get: function (t, k) {
      if (k in t) return t[k];
      if (typeof k !== 'string' || k.indexOf('spirits/') !== 0) return undefined;
      return M[k.slice(8).replace(/\.webp$/, '')] || undefined;
    } });
  })();
  // v5.1: branch forms. A number means "this stage of the Mythos you own" (on its route); '1b', '2b', '2c' name a branch form.
  function artKeyFor(id, f) {
    if (typeof f === 'string') return f;
    if (f >= 3) return '3u';
    var a = S.allies && S.allies[id]; f = f || 0;
    if (!a || f === 0 || (a.stage | 0) < f) return String(f);
    if (f === 1) return a.route && a.route[1] === 'b' ? '1b' : '1';
    var r2 = (a.route && a.route[2]) || (a.route && a.route[1] === 'b' ? 'b' : 'a');
    return r2 === 'a' ? '2' : '2' + r2;
  }
  function webArt(key, f, fallback, hue) {
    var lb = LIVE_ART['spirits/' + key + '.webp'];
    if (lb) return { url: lb, w: 40 + f * 4, h: 40 + f * 4, painted: true, fb: window.BRANCH_ART && window.BRANCH_ART[key] ? 'img/spirits/' + key + '.webp' : '' };
    if (window.BRANCH_ART && window.BRANCH_ART[key]) return { url: 'img/spirits/' + key + '.webp', w: 40 + f * 4, h: 40 + f * 4, painted: true };
    var o = {}; for (var k in fallback) o[k] = fallback[k]; if (hue) o.hue = hue; return o;
  }
  // v5.4.1: placeholder art never repeats inside a chain. Each form that has no painting yet gets its own
  // creature icon (and so its own silhouette); the real painting replaces it when it arrives.
  var PH_POOL = null, PH_LINE = {};
  function phPool() {
    if (PH_POOL) return PH_POOL;
    var seen = {}; PH_POOL = [];
    E.ALLIES.forEach(function (a) { (a.icons || []).forEach(function (ic) { if (ic && !seen[ic] && window.ICONS && window.ICONS[ic]) { seen[ic] = 1; PH_POOL.push(ic); } }); });
    PH_POOL.sort(); return PH_POOL;
  }
  function phHash(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function phIcons(id) {
    if (PH_LINE[id]) return PH_LINE[id];
    var d = E.allyDef(id) || {}, pool = phPool(), used = {}, out = {}, ic = d.icons || [];
    function pick(key, want) {
      if (want && !used[want]) { used[want] = 1; return want; }
      var h = phHash(id + '|' + key);
      for (var i = 0; i < pool.length; i++) { var c = pool[(h + i * 7) % pool.length]; if (!used[c]) { used[c] = 1; return c; } }
      return want || 'spark-spirit';
    }
    ['0', '1', '2', '1b', '2b', '2c', '2x', '3u'].forEach(function (k) { out[k] = pick(k, k.length === 1 ? ic[+k] : null); });
    var W = window.BRANCHES || {}, cid = W.CONV_OF && W.CONV_OF[id];
    if (cid) { var h2 = phHash('conv|' + cid); for (var j = 0; j < pool.length; j++) { var c2 = pool[(h2 + j * 11) % pool.length]; if (!used[c2]) { out['2v'] = c2; break; } } }
    return (PH_LINE[id] = out);
  }
  function phArt(id, key, f, el) {
    var d = E.allyDef(id) || {}, ic = phIcons(id)[key] || 'spark-spirit';
    var o = Art3.spirit({ icon: ic, el: el || d.el, form: Math.min(2, f), rarity: d.rarity }), r = {}; for (var k in o) r[k] = o[k];
    if (key === '3u') { r.w = (r.w || 48) + 8; r.h = (r.h || 48) + 8; r.ult = true; }
    r.placeholder = true; return r;
  }
  function paintedArt(name, f) {
    var lb = LIVE_ART['spirits/' + name + '.webp'];
    if (lb) return { url: lb, w: 40 + f * 4, h: 40 + f * 4, painted: true, fb: window.BRANCH_ART && window.BRANCH_ART[name] ? 'img/spirits/' + name + '.webp' : '' };
    if (window.BRANCH_ART && window.BRANCH_ART[name]) return { url: 'img/spirits/' + name + '.webp', w: 40 + f * 4, h: 40 + f * 4, painted: true };
    return null;
  }
  function spiritArt(id, form) {
    var ak = artKeyFor(id, form), f = parseInt(ak, 10) || 0, W5 = window.BRANCHES || {};
    if (ak === '2v' && W5.CONV_OF && W5.CONV_OF[id]) return paintedArt('conv_' + W5.CONV_OF[id], 2) || phArt(id, '2v', 2);
    if (ak === '2x' || ak === '3u' || /[bc]$/.test(ak)) return paintedArt(id + '_' + ak, f) || phArt(id, ak, f);
    return spiritArt0(id, f);
  }
  function spiritArt0(id, form) {
    var d = E.allyDef(id) || {}, f = form || 0, lv = LIVE_ART['spirits/' + id + '_' + f + '.webp'];
    if (lv) return { url: lv, w: 40 + f * 4, h: 40 + f * 4, painted: true, fb: (CANVA_ART[id] || PAINTED_ART[id] || (window.BRANCH_ART && window.BRANCH_ART[id + '_' + f])) ? 'img/spirits/' + id + '_' + f + '.webp' : '' };
    if (CANVA_ART[id] || PAINTED_ART[id] || (window.BRANCH_ART && window.BRANCH_ART[id + '_' + f])) return { url: 'img/spirits/' + id + '_' + f + '.webp', w: 40 + f * 4, h: 40 + f * 4, painted: true };
    return phArt(id, String(f), f);
  }
  var MON_ART = {/*MON_ART*/'b13': 1, 'b14': 1, 'b16': 1, 'b18': 1, 'b2': 1, 'b4': 1, 'b6': 1, 'b7': 1, 'b8': 1, 'b9': 1}; // v7.5.1: painted Gate foes and bosses (filled by tools/monart_list.py)
  function monsterSprite(e) {
    var key = e.sprite || 'm0_0', m, lvm = LIVE_ART['monsters/' + key + '.webp'];
    // v7.7: Gate foes are Mythos, on the map and in the tale pictures as well as in battle
    var mg = /^([mb])(\d+)/.exec(key);
    if (mg && E.hooks && E.hooks.mythFoe) { var gq = E.GATES[+mg[2]], mf = gq ? E.hooks.mythFoe(mg[1] === 'b' ? gq.boss : '', e.lvl || (gq.lvl ? gq.lvl[1] : 30), mg[1] === 'b', key) : null; if (mf) return spiritArt(mf.id, mf.form); }
    if (lvm) return { url: lvm, w: /^b/.test(key) ? 48 : 40, h: /^b/.test(key) ? 48 : 40, painted: true, fb: MON_ART[key] ? 'img/monsters/' + key + '.webp' : '' };
    if (key.indexOf('v:') === 0) return { url: npcFaceUrl(key.slice(2)), w: 48, h: 48, painted: true };
    if (key.indexOf('t:') === 0) { var tp = key.slice(2).split('/'); return { url: townFaceUrl(tp[0], tp[1]), w: 48, h: 48, painted: true }; }
    if (key.indexOf('p:') === 0) return { url: portraitUrl(PORTRAITS.some(function (x) { return x.id === key.slice(2); }) ? key.slice(2) : 'original'), w: 48, h: 48, painted: true };
    if (key.indexOf('sp:') === 0) { var p = key.split(':'); return spiritArt(p[1], +p[2]); }
    if (MON_ART[key]) return { url: 'img/monsters/' + key + '.webp', w: 64, h: 64, painted: true };
    if ((m = /^m(\d+)_(\d+)$/.exec(key))) { var g = E.GATES[+m[1]] || E.GATES[0]; return Art3.monster({ icon: g.icons[+m[2]] || g.icons[0], el: e.el, color: g.color, elite: e.elite }); }
    if ((m = /^b(\d+)$/.exec(key))) { var g2 = E.GATES[+m[1]] || E.GATES[0]; return Art3.monster({ icon: g2.icons[2], el: e.el || g2.el, color: g2.color, boss: true, elite: e.elite }); }
    return Sprites.get(key);
  }
  function artImg(sp, px, cls) { return '<img class="art' + (cls ? ' ' + cls : '') + '" src="' + sp.url + '" width="' + px + '" height="' + px + '" alt=""' + (sp.hue ? ' style="filter:hue-rotate(' + sp.hue + 'deg) saturate(1.2)"' : '') + '>'; }
  function rarChip(r) { var R = E.SPIRIT_RARITY[r] || E.SPIRIT_RARITY.common; return '<span class="rchip" style="--rc:' + R.color + '">' + R.name + '</span>'; }
  function fmtLeftShort(ms) { var h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000); return h ? h + 'h ' + m + 'm' : m + 'm'; }
  function segBar(key, cur, opts) {
    return '<div class="seg3">' + opts.map(function (o) {
      return '<button class="' + (cur === o[0] ? 'on' : '') + '" data-act="' + key + '" data-arg="' + o[0] + '">' + (o[2] ? GI(o[2], null, 16) : '') + '<span>' + o[1] + '</span>' + (o[3] ? '<i class="dot"></i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  // v7.6: the first fight with a legend or the god Mythos opens with its own short scene (once per save)
  function legendCineShots(id, foeName) {
    var god = id === E.GOD_ID, C = god ? window.GOD_CINE : (window.LEGEND_CINE || {})[id]; if (!C) return null;
    var bg = god ? bgUrl('b_heart') : (function () {
      var h = (E.LEGEND_HUNTS || []).filter(function (x) { return x.id === id; })[0], z = h && E.WORLD.zones.filter(function (q) { return q.id === h.region; })[0];
      return z && LAND_BGS[z.biome] ? bgUrl('b_' + z.biome) : bgUrl('gate' + sceneGi(h ? h.gate : 0));
    })();
    var place = C.beats[0].kicker || '';
    return C.beats.map(function (b, i) {
      var o = { who: '*', t: b.t || '', bg: bg, place: place, cam: b.cam || 'still', fx: b.fx || C.fx, tint: b.tint || C.tint, flash: b.flash, shake: b.shake, sound: b.sound };
      if (b.title) { o.title = i === 0 && foeName ? foeName : b.title; o.kicker = b.kicker; o.hold = 2600; }
      if (b.art || b.sil) o.art = (spiritArt(id, b.art === 2 ? 2 : 1) || {}).url;
      ['at', 'sil', 'from', 'move', 'light', 'grade'].forEach(function (k) { if (b[k] != null) o[k] = b[k]; else if (C[k] != null && k !== 'sil' && k !== 'from' && k !== 'at' && k !== 'move') o[k] = C[k]; });
      return o;
    });
  }
  function playLegendCine(id, foeName, onDone) {
    var shots = legendCineShots(id, foeName); if (!shots) { if (onDone) onDone(); return; }
    try { if (window.SFX && SFX.music) SFX.music(id === E.GOD_ID ? 'god' : 'legend'); } catch (e) { }
    playCinema(shots, {}, onDone);
  }
  ACTIONS.legcine = function (id) { if (!(S.cineSeen || {})[id] && !S.allies[id]) return; playLegendCine(id, null, function () { moodMusic(); }); };
  function startBattleUi(r) {
    if (r.error) { toast(r.error); return; }
    // v8.0: a rival Binder speaks first (each line waits for a tap)
    if (r.binderScene && !r.sceneDone && r.battle) { r.sceneDone = 1; var bw = r.binderScene.who; bw.bg = bw.bg || bgUrl(battleBgKey(r.battle)); playScene(bw, r.binderScene.lines, function () { startBattleUi(r); }); return; }
    var lid = r.battle && (r.battle.legendHunt || (r.battle.god ? E.GOD_ID : null));
    if (lid && !(S.cineSeen || {})[lid] && legendCineShots(lid)) {
      S.cineSeen = S.cineSeen || {}; S.cineSeen[lid] = 1;
      save(); ui.battle = r.battle; ui.bsub = null; ui.target = 0; ui.cineHold = true; renderHeader(); renderBattle(true);
      var foe = (r.battle.enemies || [])[0];
      playLegendCine(lid, foe && foe.name, function () { ui.cineHold = false; moodMusic(); scheduleAuto(); tutMaybe(['battle'], 600, true); });
      return;
    }
    save(); ui.battle = r.battle; ui.bsub = null; ui.target = 0; renderHeader(); renderBattle(true); scheduleAuto();
    tutMaybe(r.battle.wild ? ['catch', 'battle'] : ['battle'], 1000, true);
    moodMusic(); if (r.battle.weekly) sfx('boss');
  }

  // ---------- HUNT ----------
  ACTIONS.hview = function (v) { ui.hview = v; render(); $('#main').scrollTop = 0; };
  // ---------- v4.7 zodiac raids ----------
  function raidReady() { var x = E.raidInfo(S); return !x.locked && (x.sig > 0 && x.sig >= x.sigMax || x.tiers.some(function (t) { return t.reached && !t.claimed; })); }
  function raidView() {
    var x = E.raidInfo(S), d = x.def, ec = (E.ELEMENTS[x.el] || {}).color || '#ff6ad5', h = '';
    var left = Math.max(0, x.endsAt - Date.now()), lt = left > 86400000 ? Math.floor(left / 86400000) + 'd ' + Math.floor((left % 86400000) / 3600000) + 'h' : fmtLeftShort(left);
    var nx = E.allyDef(x.next);
    h += '<div class="panel raid" style="--gc:' + ec + '"><div class="raid-top">' + artImg(spiritArt(x.id, 2), 120, 'raid-art') +
      '<div style="flex:1;min-width:0"><div class="eyebrow">ZODIAC RAID \u00B7 ' + elName(x.el) + '</div><div class="ct">' + esc(x.name) + '</div>' +
      '<div class="small muted">' + esc(d.desc) + '</div><div class="small" style="margin-top:4px">Lv ' + E.showLv(x.level) + ' \u00B7 ' + x.maxHp.toLocaleString() + ' HP \u00B7 rages below 25% HP</div>' +
      '<div class="small muted">Leaves in ' + lt + '. Next: ' + esc(nx.name.split(',')[0]) + '.</div></div></div>';
    if (x.locked) return h + '<div class="center muted" style="margin-top:8px">Raids open at Lv ' + E.showLv(x.unlockLvl) + '.</div></div>';
    h += '<div class="raid-sig">' + '<span>Raid Sigils</span>' + Array.apply(null, Array(x.sigMax)).map(function (_, i) { return '<i class="' + (i < x.sig ? 'on' : '') + '"></i>'; }).join('') +
      '<span class="muted small">' + (x.sig >= x.sigMax ? 'full' : '+1 in ' + fmtLeftShort(x.nextSig)) + '</span></div>';
    h += '<div class="small" style="margin:6px 0">Catch chance if you win: <b class="gold">' + Math.round(x.chance * 100) + '%</b>' + (x.owned ? ' (you have it: wins give essence)' : '') + ' \u00B7 beaten ' + x.defeats + ' time' + (x.defeats === 1 ? '' : 's') + '</div>' +
      '<div class="btns"><button class="btn block gold" data-act="raidfight"' + (x.sig > 0 ? '' : ' disabled') + '>Fight \u00B7 1 sigil \u00B7 ' + x.turns + ' turns</button></div></div>';
    var top = x.tiers[x.tiers.length - 1].at, pct = Math.min(1, x.pct / top);
    h += '<div class="panel"><div class="ptitle">Raid Damage<small>Adds up over this 3-day raid</small></div>' +
      '<div class="raid-bar"><i style="width:' + (pct * 100).toFixed(1) + '%"></i>' + x.tiers.map(function (t) { return '<b style="left:' + (t.at / top * 100) + '%" class="' + (t.reached ? 'on' : '') + '"></b>'; }).join('') + '</div>' +
      '<div class="small muted center">' + x.dmg.toLocaleString() + ' damage \u00B7 ' + (x.pct).toFixed(1) + 'x its HP</div>' +
      x.tiers.map(function (t) {
        var r = t.reward, bits = ['\u25C6 ' + r.cr]; if (r.shards) bits.push('<span class="shard">\u2B22 ' + r.shards + '</span>'); if (r.bag) bits.push(r.bag === 'tome' ? 'Tome of Insight' : 'Energy Draught'); if (r.item) bits.push('legendary gear'); if (r.title) bits.push('title \u00AB' + esc(r.title) + '\u00BB');
        return '<div class="bty' + (t.claimed ? ' claimed' : t.reached ? ' done' : '') + '">' + GI('crown', t.claimed ? '#5fd38a' : t.reached ? '#ffd36a' : null, 26, 'bty-i') +
          '<div class="bty-m"><div class="bty-t">' + esc(t.name) + ' \u00B7 ' + t.at + 'x HP</div><div class="bty-r">' + bits.join(' \u00B7 ') + '</div></div>' +
          (t.claimed ? '<div class="bty-c">\u2713</div>' : t.reached ? '<button class="btn small gold" data-act="raidclaim" data-arg="' + t.i + '">Claim</button>' : '') + '</div>';
      }).join('') + '</div>';
    h += '<div class="muted small center">Every 3 days a new zodiac Mythos takes its turn, through all twelve. As a raid boss it is fearsome; once it joins your party it fights about like a legendary one stage behind it.</div>';
    return h;
  }
  // ---------- v4.8 Lantern Guild and townsfolk ----------
  function townFaceUrl(town, id) { return LIVE_ART['town/' + town + '/' + id + '.webp'] || 'img/town/' + town + '/' + id + '.webp'; }
  function townFace(town, id, cls) { return '<img class="' + (cls || 'npc-face') + '" src="' + townFaceUrl(town, id) + '" alt="" onerror="this.onerror=null;this.style.visibility=\'hidden\'">'; }
  function typeChip(t) { var T = E.TOWN_TYPES[t]; return T ? '<span class="tchip" style="--tc:' + T.color + '">' + GI(T.icon, T.color, 12) + T.name + '</span>' : ''; }
  function guildReady() { return E.guildReady ? E.guildReady(S) > 0 : false; }
  // v5.4.5: from Warden rank, townsfolk from every open town pin their errands on the Guild's job board
  var JOB_BOARD_RANK = 2;
  function jobOffers() {
    var out = [];
    if (!E.TOWNS || !E.errandInfo) return out;
    Object.keys(E.TOWNS).forEach(function (tid) {
      var t = E.TOWNS[tid]; if (E.landOpen && !E.landOpen(S, t.land || 0)) return;
      (t.people || []).forEach(function (p0) {
        if (p0.rank === -1) return;
        var x = E.errandInfo(S, tid, p0.id);
        if (x && x.offer) out.push({ town: t, p: p0, o: x.offer, full: x.full });
      });
    });
    return out;
  }
  function jobBoardHtml(x) {
    if (!x || !x.joined) return '';
    if (x.rank < JOB_BOARD_RANK) return '<div class="panel jobboard locked"><div class="ptitle">Job Board<small>Opens at ' + esc(x.ranks[JOB_BOARD_RANK].name) + ' rank</small></div><div class="small muted">Once you\u2019re a ' + esc(x.ranks[JOB_BOARD_RANK].name) + ', townsfolk from every town will pin their errands here so you can take them in one place.</div></div>';
    var list = jobOffers(), act = E.errandList ? E.errandList(S).length : 0;
    var h = '<div class="panel jobboard"><div class="ptitle">Job Board<small>Errands posted by townsfolk \u00B7 ' + act + '/' + (E.ERRAND_MAX || 3) + ' taken</small></div>';
    if (!list.length) return h + '<div class="small muted">No new notices today. Check back tomorrow.</div></div>';
    list.forEach(function (j) {
      h += '<div class="bty">' + GI('scroll-unfurled', '#ffd36a', 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">' + esc(j.p.name) + ' \u00B7 ' + esc(j.town.name) + '</div>' +
        '<div class="bty-r">' + esc(j.o.text) + ' \u00B7 \u25C6 ' + j.o.cr + ', ' + j.o.xp + ' XP</div></div>' +
        '<button class="btn small gold" data-act="jobtake" data-arg="' + j.town.id + '/' + j.p.id + '"' + (j.full ? ' disabled' : '') + '>' + (j.full ? 'Full' : 'Take') + '</button></div>';
    });
    return h + '</div>';
  }
  ACTIONS.jobtake = function (arg) {
    var p = String(arg).split('/'), r = E.errandAccept(S, p[0], p[1]); if (r.error) return toast(r.error);
    save(); sfx('quest'); render(); toast('Errand taken: ' + ((E.townPerson(p[0], p[1]) || {}).name || 'a townsperson') + '. It\u2019s in your quest log.');
  };
  function guildView() {
    var x = E.guildInfo(S), h = '';
    if (!x.joined) {
      h += '<div class="panel guild-join"><div class="row"><img class="npc-face" src="' + npcFaceUrl('maren') + '" alt="">' +
        '<div style="flex:1;min-width:0"><div class="eyebrow">THE LANTERN GUILD</div><div class="ct">Join the Guild</div>' +
        '<div class="small muted">Maren Oake: "The Guild keeps the lanterns lit in Veyl Harbor. Everything you do out there earns merit. Climb high enough and you\u2019ll run the place."</div></div></div>' +
        '<div class="btns"><button class="btn block gold" data-act="gjoin"' + (x.canJoin ? '' : ' disabled') + '>' + (x.canJoin ? 'Join as a Recruit' : 'Opens at Lv ' + E.showLv(x.joinLvl)) + '</button></div></div>';
      h += guildLadder(x, -1);
      return h;
    }
    var nx = x.next, pct = nx ? Math.min(1, (x.merit - x.prev.merit) / Math.max(1, nx.merit - x.prev.merit)) : 1, pr = x.promote;
    h += '<div class="panel guild-top"><div class="row"><div class="g-emblem r' + x.rank + '">' + GI('guarded-tower', '#ffd36a', 34) + '<b>' + (x.rank + 1) + '</b></div>' +
      '<div style="flex:1;min-width:0"><div class="eyebrow">LANTERN GUILD \u00B7 VEYL HARBOR</div><div class="ct">' + esc(x.rankName) + '</div>' +
      '<div class="small">' + x.merit.toLocaleString() + ' merit' + (nx ? ' \u00B7 next: ' + esc(nx.name) + ' at ' + nx.merit.toLocaleString() + ' and Lv ' + E.showLv(nx.lvl) : ' \u00B7 you lead the Guild') + '</div></div></div>' +
      (nx ? '<div class="xpbar g-bar"><i style="width:' + (pct * 100).toFixed(1) + '%"></i></div>' : '');
    if (nx && pr.ok && x.examiner) {
      var exT = (x.next && x.next.exTown) || 'veyl', exUrl = x.examiner.id === 'maren' ? npcFaceUrl('maren') : townFaceUrl(exT, x.examiner.id);
      h += '<div class="g-trial"><img class="npc-face" src="' + exUrl + '" alt=""><div style="flex:1;min-width:0"><div class="small"><b>Rank trial ready.</b> ' + esc(x.examiner.name) + ' will spar with you. Bring them down within ' + E.GUILD_TRIAL_TURNS + ' turns.</div></div>' +
        '<button class="btn small gold" data-act="gtrial">Fight \u00B7 ' + E.GUILD_TRIAL_ENERGY + ' energy</button></div>';
    } else if (nx) h += '<div class="small muted" style="margin-top:6px">' + (pr.why === 'merit' ? pr.need.toLocaleString() + ' more merit for the ' + esc(nx.name) + ' trial.' : 'Reach Lv ' + E.showLv(nx.lvl) + ' for the ' + esc(nx.name) + ' trial.') + '</div>';
    else h += '<div class="small gold" style="margin-top:6px">Lantern Eternal. Every Lantern hall in every land answers to you.</div>';
    h += '</div>';
    var st = x.stipend;
    h += '<div class="card bty' + (st.ready ? ' done' : ' claimed') + '">' + GI('two-coins', st.ready ? '#ffd36a' : '#5fd38a', 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">Daily stipend</div><div class="bty-r">\u25C6 ' + st.cr + (st.energy ? ' \u00B7 \u26A1 ' + st.energy : '') + (st.seals ? ' \u00B7 1 seal' : '') + '</div></div>' +
      (st.ready ? '<button class="btn small gold" data-act="gpay">Collect</button>' : '<div class="bty-c">\u2713</div>') + '</div>';
    h += houseHtml();
    h += jobBoardHtml(x);
    h += '<div class="panel"><div class="ptitle">Guild Board<small>New orders every day</small></div>' + x.board.map(function (o) {
      var cost = o.kind === 'hunt' ? '\u26A1 ' + o.energy : o.kind === 'donate' ? '\u25C6 ' + o.cost : '\u2B22 ' + o.cost;
      return '<div class="bty' + (o.done ? ' claimed' : '') + '">' + GI(o.kind === 'hunt' ? 'crossed-swords' : o.kind === 'donate' ? 'two-coins' : 'anvil', o.done ? '#5fd38a' : '#3fb8ff', 26, 'bty-i') +
        '<div class="bty-m"><div class="bty-t">' + esc(o.title) + '</div><div class="bty-r">' + esc(o.text) + ' \u00B7 +' + o.merit + ' merit</div></div>' +
        (o.done ? '<div class="bty-c">\u2713</div>' : '<button class="btn small" data-act="gorder" data-arg="' + o.i + '">' + cost + '</button>') + '</div>';
    }).join('') + '</div>';
    h += '<div class="panel"><div class="ptitle">Your Crew<small>' + x.recruits.length + ' of ' + x.slots + ' recruit slots</small></div>';
    if (!x.slots) h += '<div class="small muted">Reach the rank of Initiate to recruit townsfolk.</div>';
    else if (!x.recruits.length) h += '<div class="small muted">Nobody yet. Talk to townsfolk in any town, then recruit the ones who want to fight.</div>';
    else h += '<div class="crew">' + x.recruits.map(function (c) {
      return '<div class="crew-m' + (c.busy ? ' busy' : '') + '" data-act="tperson" data-arg="' + c.r.town + '/' + c.r.id + '">' + townFace(c.r.town, c.r.id, 'crew-face') + '<div class="small"><b>' + esc(c.person.name.split(' ')[0]) + '</b></div>' +
        '<div class="tiny">Lv ' + c.r.lvl + ' \u00B7 ' + E.TOWN_TYPES[c.person.type].name + '</div>' + (c.busy ? '<div class="tiny muted">away</div>' : '') + '</div>';
    }).join('') + '</div>';
    h += '</div>';
    if (x.slots) {
      h += '<div class="panel"><div class="ptitle">Expeditions<small>' + x.exps.length + ' of ' + x.expMax + ' out</small></div>';
      h += x.exps.map(function (e) {
        return '<div class="bty' + (e.done ? ' done' : '') + '">' + GI(e.def.icon, e.done ? '#ffd36a' : '#3fb8ff', 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">' + esc(e.def.name) + '</div>' +
          '<div class="bty-r">' + e.crew.map(function (c) { return esc((E.townPerson(c.town, c.id) || {}).name || c.id); }).join(', ') + ' \u00B7 ' + Math.round(e.chance * 100) + '% to go well</div></div>' +
          (e.done ? '<button class="btn small gold" data-act="gcollect" data-arg="' + e.i + '">Collect</button>' : '<div class="bty-c small">' + fmtLeftShort(e.left) + '</div>') + '</div>';
      }).join('');
      h += x.expeditions.filter(function (e) { return !e.out; }).map(function (e) {
        var d = e.def, T = E.TOWN_TYPES[d.pref];
        return '<div class="bty' + (e.locked ? ' claimed' : '') + '">' + GI(d.icon, e.locked ? null : T.color, 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">' + esc(d.name) + ' \u00B7 ' + d.hours + 'h</div>' +
          '<div class="bty-r">' + esc(d.desc) + ' Best with ' + T.name + ' recruits. +' + d.merit + ' merit</div></div>' +
          (e.locked ? '<div class="bty-c tiny">' + esc(E.GUILD_RANKS[d.rank].name) + '</div>' : '<button class="btn small" data-act="gsend" data-arg="' + d.id + '"' + (x.exps.length >= x.expMax || !x.recruits.length ? ' disabled' : '') + '>Send</button>') + '</div>';
      }).join('');
      h += '</div>';
    }
    h += guildLadder(x, x.rank);
    h += '<div class="muted small center">Merit comes from quests, Gates, Rifts, raids, bounties, jobs, townsfolk quests, trials, wild fights and catches, plus guild orders and expeditions.</div>';
    return h;
  }
  // v5.8 Guild House: rooms you build and upgrade with crystals and Gate Stone
  function houseHtml() {
    var hi = E.houseInfo ? E.houseInfo(S) : null; if (!hi) return '';
    var p = S.player, h = '<div class="panel"><div class="ptitle">Guild House<small>\u25C6 ' + p.crystals + ' \u00B7 \u25A3 ' + hi.stone + ' Gate Stone</small></div>';
    if (hi.build) h += '<div class="bty done">' + GI(hi.build.room.icon, hi.build.room.color, 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">Building: ' + esc(hi.build.room.name) + ' level ' + hi.build.lvl + '</div><div class="bty-r">Ready in ' + fmtLeftShort(hi.build.left) + '</div></div></div>';
    if (hi.harvest) h += '<div class="bty done">' + GI('health-potion', '#5fd38a', 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">The Herb Garden is ready</div><div class="bty-r">Potions and tonics to pick</div></div><button class="btn small gold" data-act="hharvest">Harvest</button></div>';
    h += hi.rooms.map(function (r) {
      var d = r.def, pips = '';
      for (var i = 0; i < r.max; i++) pips += '<span class="shield' + (i < r.lvl ? ' on' : '') + '">\u25C6</span>';
      var btn = r.building ? '<div class="bty-c small">building</div>' : !r.cost ? '<div class="bty-c">\u2713</div>' : r.locked ? '<div class="bty-c tiny">' + esc(r.needRankName) + '</div>' :
        '<button class="btn small' + (r.lvl ? '' : ' gold') + '" data-act="hbuild" data-arg="' + d.id + '"' + (hi.build || p.crystals < r.cost.cr || hi.stone < r.cost.st ? ' disabled' : '') + '>' + (r.lvl ? 'Upgrade' : 'Build') + '<br>\u25C6' + r.cost.cr + ' \u25A3' + r.cost.st + '</button>';
      return '<div class="bty' + (r.locked && !r.lvl ? ' claimed' : '') + '">' + GI(d.icon, r.lvl ? d.color : null, 26, 'bty-i') + '<div class="bty-m"><div class="bty-t">' + esc(d.name) + ' ' + pips + '</div>' +
        '<div class="bty-r">' + (r.lvl ? esc(r.now) : esc(r.next)) + '</div>' +
        (r.lvl && r.cost ? '<div class="tiny muted">Next: ' + esc(r.next) + ' \u00B7 ' + r.cost.hours + 'h to build</div>' : !r.lvl && r.cost ? '<div class="tiny muted">' + (r.locked ? 'Unlocks at ' + esc(r.needRankName) + '. ' : '') + r.cost.hours + 'h to build</div>' : '') + '</div>' + btn + '</div>';
    }).join('');
    h += '<div class="muted small center" style="margin-top:6px">Gate Stone comes from clearing Gates (more for harder Gates and first clears), Rifts, the weekly boss, raids, jobs, guild bounties, rank trials and expeditions. One room is built at a time.</div></div>';
    return h;
  }
  ACTIONS.hbuild = function (id) {
    var hi = E.houseInfo(S), r = hi.rooms.filter(function (x) { return x.def.id === id; })[0]; if (!r || !r.cost) return;
    confirmBox((r.lvl ? 'Upgrade the ' : 'Build the ') + r.def.name + ' for ' + r.cost.cr + ' crystals and ' + r.cost.st + ' Gate Stone? It takes ' + r.cost.hours + ' hour' + (r.cost.hours === 1 ? '' : 's') + '. ' + r.next, r.lvl ? 'Upgrade' : 'Build', function () {
      var o = E.houseBuild(S, id); if (o.error) return toast(o.error);
      sfx('coin'); save(); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; toast('The builders get to work');
    }, false);
  };
  ACTIONS.hharvest = function () {
    var o = E.houseHarvest(S); if (o.error) return toast(o.error);
    save(); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; toast('+' + o.potions + ' potions' + (o.tonics ? ', +' + o.tonics + ' tonics' : ''));
  };
  function guildLadder(x, cur) {
    return '<div class="panel"><div class="ptitle">Ranks<small>Recruit to Lantern Eternal</small></div><div class="g-ladder">' + x.ranks.map(function (r, i) {
      return '<div class="g-step' + (i <= cur ? ' on' : '') + (i === cur ? ' cur' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(r.name) + '</span><small>' + (i ? r.merit.toLocaleString() + ' \u00B7 Lv ' + E.showLv(r.lvl) : 'Lv ' + E.showLv(r.lvl)) + '</small>' +
        (r.slots ? '<small class="muted">' + r.slots + ' recruits \u00B7 ' + r.exp + ' exp.</small>' : '') + '</div>';
    }).join('') + '</div></div>';
  }
  function personModal(town, id) {
    var r = E.townTalk(S, town, id); if (r.error) return toast(r.error);
    var dl = E.errandTalked ? E.errandTalked(S, town, id) : [];
    save();
    var p0 = r.person, x = E.guildRecruitInfo(S, town, id), T = E.TOWN_TYPES[p0.type];
    var ei = E.errandInfo ? E.errandInfo(S, town, id) : null, erh = '';
    dl.forEach(function (e) { erh += '<div class="errand done"><b>Delivered</b> ' + esc(e.item) + ' to ' + esc(p0.name.split(' ')[0]) + '. Go back to ' + esc((E.townPerson(e.town, e.id) || {}).name || 'them') + (e.town !== town ? ' in ' + esc(E.TOWNS[e.town].name) : '') + ' for your reward.</div>'; });
    var pn = E.personNote ? E.personNote(S, town, id) : null, bioh = '';
    if (pn) bioh = '<div class="person-bio">' + (pn.bio ? '<div class="small">' + esc(pn.bio) + '</div>' : '') + (pn.line ? '<div class="tiny gold">' + esc(pn.line) + '</div>' : '') +
      '<div class="tiny muted">Lives in ' + esc(pn.homeName) + (pn.kin ? ' \u00B7 ' + esc(pn.kin.rel.charAt(0).toUpperCase() + pn.kin.rel.slice(1)) + ': ' + esc(pn.kin.name) + ', ' + esc(pn.kin.town) : '') + '</div></div>';
    if (ei && ei.offer) erh += '<div class="errand"><div class="eyebrow">ERRAND</div><div class="small">\u201C' + esc(ei.offer.text) + '\u201D</div><div class="tiny muted">Reward: \u25C6 ' + ei.offer.cr + ' and ' + ei.offer.xp + ' XP' + (S.guild ? ', plus guild merit' : '') + '</div>' +
      (ei.full ? '<div class="tiny gold">You are carrying ' + E.ERRAND_MAX + ' errands already.</div>' : '<div class="btns"><button class="btn small gold" data-act="erracc" data-arg="' + town + '/' + id + '">I\u2019ll do it</button></div>') + '</div>';
    else if (ei && ei.active) erh += '<div class="errand' + (ei.ready ? ' ready' : '') + '"><div class="eyebrow">YOUR ERRAND</div><div class="small">' + esc(ei.active.text) + '</div>' +
      (ei.active.k === 'deliver' || ei.active.k === 'travel' ? '<div class="tiny ' + (ei.ready ? 'green' : 'muted') + '">' + (ei.ready ? 'Delivered.' : 'Carrying ' + esc(ei.active.item) + ' for ' + esc(ei.active.targetName) + (ei.active.ttown && ei.active.ttown !== town ? ' in ' + esc(E.TOWNS[ei.active.ttown].name) : '') + '.') + '</div>' : ei.active.k === 'fetch' ? '<div class="tiny ' + (ei.ready ? 'green' : 'muted') + '">' + (ei.ready ? 'You have ' + esc(ei.active.item) + '.' : 'Find ' + esc(ei.active.place) + ' ' + esc(ei.active.where) + '. It is marked on your map.') + '</div>' : '<div class="bar sp"><i style="width:' + Math.round(ei.prog / ei.need * 100) + '%"></i></div><div class="tiny muted">' + ei.prog + ' / ' + ei.need + '</div>') +
      '<div class="btns">' + (ei.ready ? '<button class="btn small gold" data-act="errdone" data-arg="' + town + '/' + id + '">Hand it in</button>' : '<button class="btn small ghost" data-act="errdrop" data-arg="' + town + '/' + id + '">Give up</button>') + '</div></div>';
    erh += anglerHtml(town, id);
    var rec = '';
    if (x.have) rec = '<div class="small green">In your guild crew \u00B7 Lv ' + x.have.lvl + ' \u00B7 ' + (x.have.trips || 0) + ' expedition' + (x.have.trips === 1 ? '' : 's') + '</div>' +
      '<div class="btns"><button class="btn small ghost" data-act="gdismiss" data-arg="' + town + '/' + id + '">Let them go</button></div>';
    else if (x.can) rec = '<div class="btns"><button class="btn block gold" data-act="grecruit" data-arg="' + town + '/' + id + '">Recruit \u00B7 \u25C6 ' + x.cost + '</button></div>';
    else if (x.why) rec = '<div class="small muted">' + esc(x.why) + '</div>';
    var o = openModal('<div class="panel person"><div class="person-top">' + townFace(town, id, 'person-face') + '<div><div class="eyebrow">' + esc(E.TOWNS[town].name).toUpperCase() + '</div><div class="ct">' + esc(p0.name) + '</div>' +
      '<div class="small muted">' + esc(p0.role) + '</div><div style="margin-top:4px">' + typeChip(p0.type) + ' ' + elName(p0.el) + '</div></div></div>' +
      '<div class="person-line">' + esc(r.line) + '</div>' + bioh + (r.gift ? '<div class="small gold">They press ' + r.gift + ' crystals into your hand. "For luck."</div>' : '') + erh +
      (p0.rank >= 0 ? '<div class="tiny muted" style="margin:6px 0">' + esc(T.desc) + (x.have ? '' : ' Joins at Lv ' + Math.max(1, p0.lvl) + '.') + '</div>' : '') + rec +
      '<div class="btns" style="margin-top:8px"><button class="btn block ghost" data-act="mclose">Close</button></div></div>', { cls: 'person-m' });
    bind(o); ui.personModal = o;
    if (r.first) sfx('coin');
    render();
  }
  ACTIONS.mclose = function () { closeModal(); };
  ACTIONS.erracc = function (arg) { var p = String(arg).split('/'), r = E.errandAccept(S, p[0], p[1]); if (r.error) return toast(r.error); save(); sfx('quest'); closeModal(); render(); toast('Errand taken: ' + (E.townPerson(p[0], p[1]) || {}).name); };
  ACTIONS.errdrop = function (arg) { var p = String(arg).split('/'); confirmBox('Give up this errand? They won\u2019t ask again today.', 'Give up', function () { E.errandDrop(S, p[0], p[1]); save(); closeModal(); render(); }, true); };
  ACTIONS.errdone = function (arg) {
    var p = String(arg).split('/'), r = E.errandTurnIn(S, p[0], p[1]); if (r.error) return toast(r.error);
    save(); sfx('coin'); buzz(40); closeModal(); render(); handleEvents(r.events || []); checkProgress();
    sysMsg('Errand', 'THANK YOU', esc((E.townPerson(p[0], p[1]) || {}).name || 'They') + ' is grateful.<br><br>+' + r.cr + ' crystals \u00B7 +' + r.xp + ' XP' + (r.extra ? '<br>and ' + esc(r.extra) : '') + (r.merit ? '<br><span class="small muted">+' + r.merit + ' guild merit</span>' : ''));
  };
  ACTIONS.tperson = function (arg) { var p = String(arg).split('/'); personModal(p[0], p[1]); };
  ACTIONS.gjoin = function () {
    var r = E.guildJoin(S); if (r.error) return toast(r.error);
    save(); sfx('levelup'); render();
    sysMsg('Lantern Guild', 'WELCOME, RECRUIT', 'Maren pins a small tin lantern to your coat. "Everything you do out there earns merit now. Earn enough and you\u2019ll face a rank trial. Start with the Guild Board."');
  };
  ACTIONS.gpay = function () { var r = E.guildStipend(S); if (r.error) return toast(r.error); save(); sfx('coin'); buzz(30); render(); toast('Stipend: +' + r.stipend.cr + ' crystals' + (r.stipend.energy ? ', +' + r.stipend.energy + ' energy' : '')); };
  ACTIONS.gorder = function (i) {
    var r = E.guildOrder(S, i); if (r.error) return toast(r.error);
    if (r.battle) return startBattleUi(r);
    save(); sfx('coin'); render(); toast(r.order.title + ': +' + r.order.merit + ' merit');
  };
  ACTIONS.gtrial = function () { startBattleUi(E.guildTrial(S)); };
  ACTIONS.grecruit = function (arg) {
    var p = String(arg).split('/'), r = E.guildRecruit(S, p[0], p[1]); if (r.error) return toast(r.error);
    save(); sfx('levelup'); buzz(60); closeModal(); render();
    sysMsg('Lantern Guild', r.person.name.toUpperCase() + ' JOINS', esc(r.person.name) + ' signs the Guild roll. Send them on expeditions from the Guild page.');
  };
  ACTIONS.gdismiss = function (arg) {
    var p = String(arg).split('/');
    confirmBox('Let ' + (E.townPerson(p[0], p[1]) || {}).name + ' leave your crew? If you recruit them again later, they start back at their first level.', 'Let go', function () {
      var r = E.guildDismiss(S, p[0], p[1]); if (r.error) return toast(r.error); save(); closeModal(); render();
    }, true);
  };
  ACTIONS.gsend = function (expId) {
    var x = E.guildInfo(S), d = E.GUILD_EXPEDITIONS.filter(function (e) { return e.id === expId; })[0]; if (!d) return;
    var free = x.recruits.filter(function (c) { return !c.busy; });
    if (!free.length) return toast('Everyone in your crew is away.');
    var o = openModal('<div class="panel"><div class="ptitle">' + esc(d.name) + '<small>' + d.hours + ' hours \u00B7 up to 3 recruits</small></div><div class="small muted">' + esc(d.desc) + ' ' + E.TOWN_TYPES[d.pref].name + ' recruits count for more.</div>' +
      '<div class="crew pick">' + free.map(function (c) {
        return '<label class="crew-m"><input type="checkbox" value="' + c.r.town + '/' + c.r.id + '">' + townFace(c.r.town, c.r.id, 'crew-face') + '<div class="small"><b>' + esc(c.person.name.split(' ')[0]) + '</b></div><div class="tiny">Lv ' + c.r.lvl + ' \u00B7 ' + E.TOWN_TYPES[c.person.type].name + '</div></label>';
      }).join('') + '</div><div class="center small" id="gchance">Pick a crew.</div>' +
      '<div class="btns"><button class="btn block gold" id="gsendgo" disabled>Send</button><button class="btn block ghost" data-act="mclose">Cancel</button></div></div>');
    bind(o);
    function picked() { return Array.prototype.filter.call(o.querySelectorAll('input[type=checkbox]'), function (c) { return c.checked; }).map(function (c) { return c.value; }); }
    Array.prototype.forEach.call(o.querySelectorAll('input[type=checkbox]'), function (c) {
      c.onchange = function () {
        var pk = picked(); if (pk.length > 3) { c.checked = false; pk = picked(); toast('Three recruits at most.'); }
        o.querySelector('#gchance').innerHTML = pk.length ? Math.round(E.guildChance(S, expId, pk) * 100) + '% chance it goes well' : 'Pick a crew.';
        o.querySelector('#gsendgo').disabled = !pk.length;
      };
    });
    o.querySelector('#gsendgo').onclick = function () {
      var r = E.guildSend(S, expId, picked()); if (r.error) return toast(r.error);
      save(); sfx('gate'); closeModal(o); render(); toast(d.name + ': back in ' + d.hours + 'h');
    };
  };
  ACTIONS.gcollect = function (i) {
    var r = E.guildCollect(S, i); if (r.error) return toast(r.error);
    var x = r.result; save(); sfx(x.success ? 'coin' : 'hit'); render();
    sysMsg('Expedition', (x.success ? 'IT WENT WELL' : 'IT WENT BADLY') + ': ' + x.def.name.toUpperCase(),
      '<span class="gold">+' + x.cr + ' crystals</span> \u00B7 +' + x.merit + ' merit' + (x.shards ? ' \u00B7 <span class="shard">\u2B22 ' + x.shards + '</span>' : '') + (x.potions ? ' \u00B7 +' + x.potions + ' potions' : '') + (x.seals ? ' \u00B7 +' + x.seals + ' seals' : '') +
      (x.item ? '<div class="loot">' + itemRowHtml(x.item, false) + '</div>' : '') +
      (x.levels.length ? '<div class="small green" style="margin-top:6px">' + x.levels.map(function (l) { return esc(l.name) + ' reached Lv ' + l.lvl; }).join(' \u00B7 ') + '</div>' : ''));
  };
  ACTIONS.raidfight = function () { startBattleUi(E.startRaid(S)); };
  ACTIONS.raidclaim = function (i) {
    var r = E.claimRaidTier(S, i); if (r.error) return toast(r.error);
    save(); sfx('coin'); buzz(40); render();
    sysMsg('Raid', r.tier.name.toUpperCase(), '<span class="gold">+' + r.reward.cr + ' crystals</span> \u00B7 <span class="shard">\u2B22 ' + (r.reward.shards || 0) + '</span>' + (r.reward.item ? '<div class="loot">' + itemRowHtml(r.reward.item, false) + '</div>' : '') + (r.reward.title ? '<br>New title: <b>' + esc(r.reward.title) + '</b>' : ''), 'lvl');
  };
  VIEWS.hunt = function () {
    var hv = ui.hview || 'map', ready = E.havenReady(S);
    if (hv === 'gates' || hv === 'haven') hv = ui.hview = 'map'; // v7.2: the Haven list is gone; everyone lives in the walkable towns
    var h = (hv === 'map' ? '' : '<div class="view-title">Hunt</div>') + (hv === 'map' ? weeklyCard(true) + riftCard() : '') +
      segBar('hview', hv, [['map', 'Map', 'treasure-map'], ['shop', 'Shop', 'health-potion'], ['legends', 'Legends', 'dragon-head', E.legendReady && E.legendReady(S) > 0], ['contracts', 'Jobs', 'scroll-quill'], ['raid', 'Raid', 'crown', E.raidInfo && raidReady()], ['guild', 'Guild', 'guarded-tower', guildReady()], ['arena', 'Arena', 'crossed-swords']]);
    if (S.tw && hv !== 'map' && window.TOWNMAPS && twMap()) h += '<button class="btn small ghost twback" data-act="hview" data-arg="map">\u2190 Back to ' + esc(placeName(twMap(), twTown(), twKind())) + '</button>';
    if (hv === 'map') h += mapView();
    else if (hv === 'legends' || hv === 'trials') h += legendsView();
    else if (hv === 'contracts') h += contractsView();
    else if (hv === 'arena') h += arenaView();
    else if (hv === 'shop') h += shopView();
    else if (hv === 'smith') h += smithView();
    else if (hv === 'raid') h += raidView();
    else if (hv === 'guild') h += guildView();
    else h += mapView();
    return h;
  };
  // v4.2: item shop and bag
  function shopView() {
    var sv = ui.sview || 'supplies';
    var h0 = segBar('sview', sv, [['supplies', 'Supplies', 'health-potion'], ['armory', 'Armory', 'anvil']]);
    if (sv === 'armory') return energyLine() + h0 + armoryView();
    var p = S.player, h = energyLine() + h0;
    var bagItems = E.SHOP_ITEMS.filter(function (it) { return it.kind === 'bag' && E.shopOwned(S, it.id) > 0; });
    h += '<div class="panel"><div class="ptitle">Your Bag<small>Use these any time outside a battle</small></div>' +
      (bagItems.length ? bagItems.map(function (it) {
        return '<div class="row shop-row">' + (it.pic ? '<img class="shop-pic" src="' + artUrl(it.pic) + '" alt="">' : GI(it.icon, it.color, 26)) + '<div style="flex:1;min-width:0"><b>' + esc(it.name) + '</b> <span class="muted">\u00D7' + E.shopOwned(S, it.id) + '</span><div class="small muted">' + esc(it.desc) + '</div></div>' +
          '<button class="btn small gold" data-act="shopuse" data-arg="' + it.id + '">Use</button></div>';
      }).join('') : '<div class="muted small">Empty. Energy potions, incense, charms and tomes you buy wait here.</div>') + '</div>';
    var deal = E.shopDeal ? E.shopDeal(S) : null;
    h += '<div class="panel"><div class="ptitle">Item Shop<small>You have \u25C6 ' + p.crystals + ' \u00B7 prices grow with your level</small></div>' + E.SHOP_ITEMS.map(function (it) {
      var have = E.shopOwned(S, it.id), full = it.max && have >= it.max, pr = E.shopPrice ? E.shopPrice(S, it) : it.price, poor = p.crystals < pr;
      var li = E.shopLimit ? E.shopLimit(S, it.id) : null, wait = li && !li.left;
      var lim = li ? '<div class="small ' + (wait ? 'red' : 'gold') + '">' + (wait ? 'Sold out for you. Next one in ' + fmtLeftShort(li.nextAt - Date.now()) : li.left + ' of ' + li.n + ' left (refills every ' + li.h + 'h)') + '</div>' : '';
      return '<div class="row shop-row">' + (it.pic ? '<img class="shop-pic" src="' + artUrl(it.pic) + '" alt="">' : GI(it.icon, it.color, 26)) + '<div style="flex:1;min-width:0"><b>' + esc(it.name) + '</b> ' + (it.kind === 'crate' ? '' : '<span class="muted small">have ' + have + (it.max ? '/' + it.max : '') + '</span>') + (it.id === deal ? ' <span class="newtag">DEAL \u221240%</span>' : '') + '<div class="small muted">' + esc(it.desc) + '</div>' + lim + '</div>' +
        '<button class="btn small" data-act="shopbuy" data-arg="' + it.id + '"' + (full || poor || wait ? ' disabled' : '') + '>' + (full ? 'Full' : wait ? 'Wait' : '\u25C6 ' + pr) + '</button></div>';
    }).join('') + '</div>';
    return h;
  }
  ACTIONS.sview = function (v) { ui.sview = v; render(); $('#main').scrollTop = 0; };
  ACTIONS.shopbuy = function (id) {
    var it0 = E.shopItem(id);
    if (it0 && it0.kind === 'crate') return confirmBox('Open a Mystery Gear Crate for ' + E.shopPrice(S, it0) + ' crystals? It always holds Rare gear or better for your level.', 'Open it', function () {
      var r2 = E.shopBuy(S, id, 1); if (r2.error) return toast(r2.error);
      sfx('coin'); save(); render(); buzz(30);
      if (r2.items && r2.items[0]) itemModal(r2.items[0].uid, true);
    }, false);
    var r = E.shopBuy(S, id, 1); if (r.error) return toast(r.error);
    sfx('coin');
    save(); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; buzz(15);
    toast('Bought ' + E.shopItem(id).name + ' \u00B7 \u25C6 ' + S.player.crystals + ' left');
  };
  ACTIONS.shopuse = function (id) {
    var r = E.shopUse(S, id); if (r.error) return toast(r.error);
    save(); var y = $('#main').scrollTop; render(); $('#main').scrollTop = y; buzz(25);
    toast(E.shopItem(id).name + ': ' + r.msg);
    if (r.events && r.events.length) handleEvents(r.events);
  };
  function energyLine() {
    var p = S.player;
    var qc = E.questCharge ? E.questCharge(S) : null;
    return '<div class="infobar">' + curIco('cur_en') + '<b>' + p.energy + '</b><span class="muted">/ ' + E.MAX_ENERGY + '</span>' + (qc ? '<span class="chg-chip' + (qc.n ? ' on' : '') + '" data-act="tab" data-arg="quests" title="Tonight\u2019s Charge">\u2726 +' + qc.rewardPct + '%</span>' : '') + '<span class="spacer"></span>' +
      GI('health-potion', '#ff6a8a', 16) + '<b>' + p.potions + '</b>' + curIco('cur_sh') + '<b>' + (p.shards || 0) + '</b><span class="muted">shards</span></div>';
  }
  // v7.1: dungeon breaks and unstable Rifts you have seen
  function riftCard() {
    if (!E.gatesInfo || !S.world) return '';
    var gi = E.gatesInfo(S), h = '';
    gi.breaks.forEach(function (b) {
      var g = E.GATES[b.gi];
      h += '<div class="card rift brk" style="--gc:#ff3b4a"><div class="rift-glow"></div><div class="row">' + GI('dread-skull', '#ff6a8a', 34) +
        '<div style="flex:1;min-width:0"><div class="eyebrow">DUNGEON BREAK · ' + esc(b.region.toUpperCase()) + '</div><div class="ct">' + esc(g.name) + ' broke open</div>' +
        '<div class="muted small">' + b.left + ' of ' + b.of + ' escaped packs still loose (red skulls on the map). Shop prices are up until it ends.</div></div></div></div>';
    });
    gi.rifts.filter(function (r) { return r.unstable && r.seen; }).forEach(function (r) {
      var g = E.GATES[r.gi];
      h += '<div class="card rift" style="--gc:#ff8a3a"><div class="rift-glow"></div><div class="row">' + GI('magic-portal', '#ff8a3a', 34) +
        '<div style="flex:1;min-width:0"><div class="eyebrow">UNSTABLE RIFT · BREAKS IN <span class="ev-clock" data-end="' + (Date.now() + r.left) + '">' + fmtLeftShort(r.left) + '</span></div><div class="ct">' + esc(g.name) + '</div>' +
        '<div class="muted small">In ' + esc(r.region) + '. Beat its boss before it breaks. Sealing it pays extra Gate Stone.</div></div></div></div>';
    });
    return h;
  }
  // ---------- v3.8: Gate dungeon crawl ----------
  var dunEl = null;
  // ---------- v7.1: Gates are caves you explore ----------
  // The whole run is one map: chambers, tunnels, dead ends. Fog lifts as you walk. Wild Mythos jump out of the dark,
  // things glint on the floor, elites stand in the tunnels and the boss waits in one of the far chambers.
  function dunRoomLabel() { var pr = E.dungeonProgress(S); return pr ? 'EXPLORED ' + pr.pct + '%' : 'GATE'; }
  function dunMiniProgress() {
    var pr = E.dungeonProgress(S); if (!pr) return '';
    return '<div class="dprog small" style="margin:6px 0"><div class="dbar"><i style="width:' + pr.pct + '%"></i></div><div class="muted center">Explored ' + pr.pct + '% of the Gate</div></div>';
  }
  function dunContinueCard() {
    var run = S.dungeon; if (!run || run.v !== 2) return '';
    var g = E.GATES[run.gi], pr = E.dungeonProgress(S);
    return '<div class="card dcont" style="--gc:' + g.color + '"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">INSIDE A GATE' + (run.hard ? ' \u00B7 HARD' : '') + '</div><div class="ct">' + esc(g.name) + '</div>' +
      '<div class="dbar" style="margin-top:6px"><i style="width:' + pr.pct + '%"></i></div><div class="muted small">Explored ' + pr.pct + '%</div></div>' +
      '<button class="btn gold" data-act="dopen">Continue</button></div></div>';
  }
  ACTIONS.dopen = function () { openDungeon(); };
  function startDungeonUi(r) {
    if (r.error) { toast(r.error); return; }
    save(); renderHeader(); openDungeon();
    if (r.dungeon && r.dungeon.crimson) { sfx('boss'); buzz([60, 40, 120]); sysMsg('Warning', 'A CRIMSON SEAL', 'The entrance slams shut and the light turns red.<br><br>You can\u2019t leave or run from fights until the boss falls. The creatures here are stronger, and the rewards are far greater.', 'crimson'); }
  }
  var DT = 40, DSRC = 32;
  function dunTheme(run) { var g = E.GATES[run.gi] || {}; return run.final ? 'shadow' : run.hollow ? 'shadow' : ({ fire: 1, water: 1, earth: 1, storm: 1, frost: 1, light: 1, shadow: 1 }[g.el] ? g.el : 'earth'); }
  // v7.8.2: soft, painted Gate maps. The ground is drawn once per run from painted seamless textures (worn flagstones,
  // the Gate's own ground in patches, cracked slabs in the tunnels), cut out of the rock with a soft-edged mask, with
  // wall faces, shadows under the walls, props and braziers. Each frame only lays the objects and a soft fog on top.
  var DUN_ART = {};
  function dunArt(th, cb) {
    var A = DUN_ART[th];
    if (!A) {
      A = DUN_ART[th] = { n: 0, cbs: [] };
      ['soft_' + th, 'face_' + th, 'deco_' + th, 'objs'].forEach(function (k) {
        var im = new Image(); A[k.split('_')[0]] = im;
        im.onload = im.onerror = function () { A.n++; if (A.n === 4) { A.ready = true; A.cbs.splice(0).forEach(function (f) { f(A); }); } };
        im.src = artUrl('dungeon/' + k + '.webp');
      });
    }
    if (A.ready) cb(A); else A.cbs.push(cb);
  }
  function dunCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function dunHash(x, y, k) { var h = (x * 73856093 ^ y * 19349663 ^ (k || 0) * 83492791) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }
  function dunPat(ctx, sheet, i) {
    var c = dunCanvas(256, 256), x = c.getContext('2d'); if (!x || !x.drawImage) return '#222';
    try { x.drawImage(sheet, i * 256, 0, 256, 256, 0, 0, 256, 256); return ctx.createPattern(c, 'repeat') || '#222'; } catch (e) { return '#222'; }
  }
  function dunBase(run, cave, A) {
    var vopen = E.dungeonVaultOpen ? E.dungeonVaultOpen(S) : false, key = run.gi + ':' + run.seed + ':' + (run.hollow ? 1 : 0) + ':' + cave.W + 'x' + cave.H + ':' + (vopen ? 1 : 0) + ':' + dunTheme(run);
    if (ui.dbase && ui.dbase.key === key) return ui.dbase.c;
    var T = DSRC, W = cave.W * T, H = cave.H * T, base = dunCanvas(W, H), b = base.getContext('2d');
    if (!b || !b.drawImage) return null;
    function tc(x, y) { return (cave.rows[y] || '').charAt(x) || '#'; }
    function open(x, y) { var c = tc(x, y); return c !== '#' && (c !== 'C' || vopen); }
    var inRoom = {}; cave.nodes.forEach(function (n) { if (n.small) return; for (var y = n.y0; y <= n.y1; y++) for (var x = n.x0; x <= n.x1; x++) inRoom[x + ',' + y] = n; });
    var objAt = {}; cave.objs.forEach(function (o) { objAt[o.x + ',' + o.y] = o; });
    // rock
    b.fillStyle = dunPat(b, A.soft, 3); b.fillRect(0, 0, W, H); b.fillStyle = 'rgba(0,0,0,.32)'; b.fillRect(0, 0, W, H);
    // wall faces over open ground
    var faceRows = [];
    for (var y = 0; y < cave.H; y++) for (var x = 0; x < cave.W; x++) {
      if (open(x, y) || !open(x, y + 1)) continue;
      faceRows.push([x, y]);
    }
    // v7.8.2: the faces are laid after the floor, reaching a little onto it, so wall and floor meet with no gap
    // they are painted on a layer of their own and cut out with a soft mask (wobbly ends, top fading into the rock),
    // so they sit in the same soft look as the floor instead of standing out as hard bricks
    function faces() {
      if (!faceRows.length) return;
      var fc = dunCanvas(W, H), fg = fc.getContext('2d'); if (!fg || !fg.drawImage) return;
      faceRows.forEach(function (p) { try { fg.drawImage(A.face, (p[0] * T) % 256, 0, T, 96, p[0] * T, p[1] * T - T * 0.25, T, T * 1.38); } catch (e) { } });
      var isF = {}; faceRows.forEach(function (p) { isF[p[0] + ',' + p[1]] = 1; });
      var fm = dunCanvas(cave.W * q, cave.H * q), fmg = fm.getContext('2d'); fmg.fillStyle = '#fff';
      faceRows.forEach(function (p) {
        var x = p[0], y = p[1], L = isF[(x - 1) + ',' + y], R = isF[(x + 1) + ',' + y], hh = dunHash(x, y, 21);
        var x0 = x * q + (L ? -1 : 1 + hh % 2), x1 = (x + 1) * q + (R ? 1 : -1 - (hh >>> 4) % 2), y0 = y * q - q * 0.2, y1 = (y + 1) * q + q * 0.12;
        fmg.fillRect(x0, y0, x1 - x0, y1 - y0);
      });
      var fs = dunCanvas(W, H), fsg = fs.getContext('2d'); fsg.imageSmoothingEnabled = true; fsg.drawImage(fm, 0, 0, W, H);
      fg.globalCompositeOperation = 'destination-in'; fg.drawImage(fs, 0, 0);
      // the top of each face fades into the rock above it
      fg.globalCompositeOperation = 'destination-out';
      faceRows.forEach(function (p) {
        if (!fg.createLinearGradient) return;
        var y0 = p[1] * T - T * 0.28, gr = fg.createLinearGradient(0, y0, 0, y0 + T * 0.55);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = gr; fg.fillRect(p[0] * T - 2, y0, T + 4, T * 0.55);
      });
      b.drawImage(fc, 0, 0);
    }
    // the floor: three textures mixed, cut out with a soft mask
    var F = dunCanvas(W, H), f = F.getContext('2d');
    f.fillStyle = dunPat(f, A.soft, 0); f.fillRect(0, 0, W, H);
    function blobs(n, rmin, rmax, salt) {
      var c = dunCanvas(W, H), g = c.getContext('2d');
      for (var i = 0; i < n; i++) {
        var hx = dunHash(i, salt, run.seed | 0), cx = (hx % 997) / 997 * W, cy = ((hx >>> 10) % 991) / 991 * H, r = (rmin + ((hx >>> 20) % 100) / 100 * (rmax - rmin)) * T;
        var gr = g.createRadialGradient ? g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r) : null;
        if (gr && gr.addColorStop) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; }
        else g.fillStyle = '#fff';
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      }
      return c;
    }
    function layer(texI, mask) {
      var c = dunCanvas(W, H), g = c.getContext('2d'); g.fillStyle = dunPat(g, A.soft, texI); g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); f.drawImage(c, 0, 0);
    }
    layer(1, blobs(Math.round(cave.W * cave.H / 26), 2, 4.5, 11));
    // tunnels between chambers get the big cracked slabs
    var q = 8, tm = dunCanvas(cave.W * q, cave.H * q), tg = tm.getContext('2d'); tg.fillStyle = '#fff';
    for (y = 0; y < cave.H; y++) for (x = 0; x < cave.W; x++) if (open(x, y) && !inRoom[x + ',' + y]) tg.fillRect(x * q - 2, y * q - 2, q + 4, q + 4);
    var tbig = dunCanvas(W, H), tb = tbig.getContext('2d'); tb.imageSmoothingEnabled = true; tb.drawImage(tm, 0, 0, W, H);
    layer(2, tbig);
    // the open-ground mask: drawn small and hard with a wobbly edge, then scaled up so the edge comes out soft
    var ms = dunCanvas(cave.W * q, cave.H * q), m = ms.getContext('2d'); m.fillStyle = '#fff';
    for (y = 0; y < cave.H; y++) for (x = 0; x < cave.W; x++) {
      if (!open(x, y)) continue;
      m.fillRect(x * q, y * q, q, q);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d, k) {
        if (open(x + d[0], y + d[1])) return;
        var hh = dunHash(x, y, k + 3), off = 2 + hh % 3;
        m.beginPath(); m.arc(x * q + q / 2 + d[0] * off, y * q + q / 2 + d[1] * off, q * (0.42 + (hh >>> 8) % 20 / 100), 0, Math.PI * 2); m.fill();
      });
    }
    // v7.8.2: kept at 8 px a tile (no extra shrink), so the soft edge is a few pixels wide, not a blur
    var MQ = q, mid = ms;
    // a soft shadow where the walls stand over the floor, and a little darkness all along the edges
    var inv = dunCanvas(cave.W * MQ, cave.H * MQ), ig = inv.getContext('2d'); ig.fillStyle = '#000'; ig.fillRect(0, 0, cave.W * MQ, cave.H * MQ); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(mid, 0, 0);
    f.imageSmoothingEnabled = true;
    f.globalAlpha = 0.5; f.drawImage(inv, 0, 0, cave.W * MQ, cave.H * MQ, 0, T * 0.26, W, H);
    f.globalAlpha = 0.36; f.drawImage(inv, 0, 0, cave.W * MQ, cave.H * MQ, -T * 0.1, -T * 0.1, W + T * 0.2, H + T * 0.2);
    f.globalAlpha = 1;
    f.globalCompositeOperation = 'destination-in'; f.drawImage(mid, 0, 0, W, H); f.globalCompositeOperation = 'source-over';
    // a dark rim in the rock all around the open ground, so the edge reads clearly but stays soft
    var hal = dunCanvas(cave.W * MQ, cave.H * MQ), hg = hal.getContext('2d'); hg.fillStyle = '#000'; hg.fillRect(0, 0, cave.W * MQ, cave.H * MQ); hg.globalCompositeOperation = 'destination-in'; hg.drawImage(mid, 0, 0);
    b.imageSmoothingEnabled = true; b.globalAlpha = 0.34;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { b.drawImage(hal, 0, 0, cave.W * MQ, cave.H * MQ, d[0] * T * 0.14, d[1] * T * 0.14, W, H); });
    b.globalAlpha = 1;
    b.drawImage(F, 0, 0);
    faces();
    // props, on open ground away from objects and doorways
    function deco(i, x, y, sc, ox, oy) { var s = T * (sc || 0.85); try { b.drawImage(A.deco, i * 64, 0, 64, 64, x * T + (T - s) / 2 + (ox || 0), y * T + T - s + (oy || 0), s, s); } catch (e) { } }
    for (y = 1; y < cave.H - 1; y++) for (x = 1; x < cave.W - 1; x++) {
      if (!open(x, y) || objAt[x + ',' + y] || tc(x, y) === 'D') continue;
      var hh = dunHash(x, y, 7), r = hh % 100, ox = ((hh >>> 8) % 13) - 6, oy = ((hh >>> 12) % 9) - 4, room = inRoom[x + ',' + y];
      var walls = (open(x + 1, y) ? 0 : 1) + (open(x - 1, y) ? 0 : 1) + (open(x, y + 1) ? 0 : 1) + (open(x, y - 1) ? 0 : 1);
      if (r < 4) deco(4, x, y, 1.1, ox, oy);
      else if (r < 9 && walls) deco(0, x, y, 0.8, ox, oy);
      else if (r < 11) deco(1, x, y, 0.7, ox, oy);
      else if (r < 14 && walls) deco(5, x, y, 0.75, ox, oy);
      else if (r < 15 && room && walls) deco(6, x, y, 0.95, ox, -2);
    }
    // broken pillars in the bigger chambers
    cave.nodes.forEach(function (n) {
      if (n.small || n.x1 - n.x0 < 6 || n.y1 - n.y0 < 5) return;
      [[n.x0 + 1, n.y0 + 1], [n.x1 - 1, n.y0 + 1], [n.x0 + 1, n.y1 - 1], [n.x1 - 1, n.y1 - 1]].forEach(function (p, k) {
        if (dunHash(n.id, k, 5) % 3 || !open(p[0], p[1]) || objAt[p[0] + ',' + p[1]]) return; deco(2, p[0], p[1], 1.0, 0, -2);
      });
    });
    // braziers at the foot of some walls, with a warm glow
    var th = dunTheme(run), glowC = { fire: '255,140,60', water: '120,200,255', earth: '170,230,120', storm: '255,230,120', frost: '220,246,255', light: '255,230,160', shadow: '190,130,255' }[th] || '255,200,120';
    faceRows.forEach(function (p) {
      var x = p[0], y = p[1];
      if (dunHash(x, y, 9) % 7 || objAt[x + ',' + (y + 1)]) return;
      if (!b.createRadialGradient) return;
      var gx = x * T + T / 2, gy = (y + 1) * T + T * 0.2, gr = b.createRadialGradient(gx, gy, 2, gx, gy, T * 2.4);
      gr.addColorStop(0, 'rgba(' + glowC + ',.38)'); gr.addColorStop(1, 'rgba(' + glowC + ',0)');
      b.globalCompositeOperation = 'lighter'; b.fillStyle = gr; b.fillRect(gx - T * 2.4, gy - T * 2.4, T * 4.8, T * 4.8); b.globalCompositeOperation = 'source-over';
      deco(3, x, y + 1, 0.8, 0, -T * 0.45);
    });
    // the cracked wall of a hidden room: a hairline crack with a faint light behind it
    cave.objs.forEach(function (o) { if (o.t === 'crack' && !vopen) deco(7, o.x, o.y, 1.0, 0, 0); });
    ui.dbase = { key: key, c: base };
    return base;
  }
  function dunDraw(run) {
    var cv = document.getElementById('dtcanvas'); if (!cv) return;
    var ctx = null; try { ctx = cv.getContext('2d'); } catch (e) { } if (!ctx || !ctx.drawImage) return;
    var cave = E.dungeonCave(S);
    dunArt(dunTheme(run), function (A) {
      if (!S.dungeon || S.dungeon !== run) return;
      var T = DSRC, base = dunBase(run, cave, A);
      ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, cv.width, cv.height);
      if (base) ctx.drawImage(base, 0, 0);
      // chests, camps and shrines stand on the ground (painted, the same hand as the map markers)
      cave.objs.forEach(function (o) {
        if (run.taken[o.id] || !E.dungeonSeen(S, o.x, o.y)) return;
        var i = o.t === 'chest' ? (o.vault ? 1 : 0) : o.t === 'camp' ? 2 : o.t === 'shrine' ? 3 : -1; if (i < 0) return;
        var s = T * (o.vault && !o.small ? 1.15 : 1.0);
        try { ctx.drawImage(A.objs, i * 64, 0, 64, 64, o.x * T + (T - s) / 2, o.y * T + T - s, s, s); } catch (e) { }
      });
      // soft fog: one pixel a tile, scaled up smoothly
      var fc = dunCanvas(cave.W, cave.H), fx = fc.getContext('2d');
      if (fx && fx.createImageData) {
        var id = fx.createImageData(cave.W, cave.H), dd = id.data;
        for (var y = 0; y < cave.H; y++) for (var x = 0; x < cave.W; x++) {
          var k = (y * cave.W + x) * 4, a = 255;
          if (E.dungeonSeen(S, x, y)) { var d = Math.abs(x - run.x) + Math.abs(y - run.y); a = d > 4 ? Math.round(Math.min(0.55, (d - 4) * 0.08) * 255) : 0; }
          dd[k] = 4; dd[k + 1] = 5; dd[k + 2] = 10; dd[k + 3] = a;
        }
        fx.putImageData(id, 0, 0);
        ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { }
        ctx.drawImage(fc, 0, 0, cave.W, cave.H, 0, 0, cave.W * T, cave.H * T);
      }
    });
  }
  function dobjIcon(i, sz) { return '<i class="dobj" style="--di:' + i + ';--ds:' + (sz || 40) + 'px;background-image:url(' + artUrl('dungeon/objs.webp') + ')"></i>'; }
  function dunMarks(run) {
    var el = document.getElementById('dtmarks'); if (!el) return;
    var cave = E.dungeonCave(S), g = E.GATES[run.gi], h = '';
    cave.objs.forEach(function (o) {
      if (run.taken[o.id] || !E.dungeonSeen(S, o.x, o.y)) return;
      var L = o.x * DT, Tp = o.y * DT;
      if (o.t === 'item') h += '<div class="dtobj glint" style="left:' + L + 'px;top:' + Tp + 'px"><i></i></div>';
      else if (o.t === 'key') h += '<div class="dtobj keyo" style="left:' + L + 'px;top:' + Tp + 'px">' + dobjIcon(4, 34) + '</div>';
      else if (o.t === 'door') h += '<div class="dtobj dooro' + (run.key ? ' unlocked' : '') + '" style="left:' + L + 'px;top:' + Tp + 'px">' + dobjIcon(run.key ? 6 : 5, 40) + '</div>';
      else if (o.t === 'exit') h += '<div class="dtobj exito" style="left:' + L + 'px;top:' + Tp + 'px">' + dobjIcon(7, 40) + '</div>';
      else if (o.t === 'elite' || o.t === 'boss') {
        var sp = run.final && o.t === 'boss' && window.finalBossArt ? window.finalBossArt() : monsterSprite({ sprite: o.t === 'boss' ? 'b' + run.gi : 'm' + run.gi + '_' + ((o.x + o.y) % (g.minions.length || 1)), el: g.el, elite: o.t === 'elite' });
        var big = o.t === 'boss';
        h += '<div class="dtobj foe' + (big ? ' boss' : '') + '" style="left:' + (L - (big ? DT * 0.6 : 0)) + 'px;top:' + (Tp - (big ? DT * 1.1 : DT * 0.25)) + 'px;--gc:' + (run.final ? '#ffd36a' : g.color) + '"><img src="' + sp.url + '" alt=""' + (sp.hue ? ' style="filter:hue-rotate(' + sp.hue + 'deg)"' : '') + '></div>';
      }
    });
    el.innerHTML = h;
  }
  function dunStats(run) {
    var el = document.getElementById('dstatbox'); if (!el) return;
    var d = E.derived(S), rule = E.dungeonRule(S), hpP = Math.round(run.hp / d.maxHp * 100), mpP = Math.round(run.mp / d.maxMp * 100), pr = E.dungeonProgress(S), here = E.dungeonHere(S);
    var spring = E.fieldAbilities(S).filter(function (x) { return x.id === 'spring' && x.learned; })[0];
    el.innerHTML = '<div class="dstat"><div class="bar hp"><i style="width:' + hpP + '%"></i><span>HP ' + Math.round(run.hp) + ' / ' + d.maxHp + '</span></div><div class="bar mp"><i style="width:' + mpP + '%"></i><span>MP ' + Math.round(run.mp) + ' / ' + d.maxMp + '</span></div>' +
      '<button class="btn small" data-x="dpotion"' + (S.player.potions && run.hp < d.maxHp && !(rule && rule.id === 'nopotion') ? '' : ' disabled') + '>\u271A Potion x' + S.player.potions + '</button>' +
      (spring ? '<button class="btn small" data-x="dspring">' + GI('water-splash', '#7fd4ff', 14) + ' Healing Spring</button>' : '') + '</div>' +
      (run.bless.length ? '<div class="dbless">' + run.bless.map(function (id) { var bl = E.DUNGEON_BLESS.filter(function (x) { return x.id === id; })[0]; return '<span class="chip">' + GI('star-swirl', '#7fe8ff', 12) + ' ' + esc(bl.name) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="dfound small">' + (run.key ? '<span class="chip gold">' + GI('key', '#ffd36a', 12) + ' Sigil</span> ' : '') + '<span class="muted">Found ' + run.got.picks + ' thing' + (run.got.picks === 1 ? '' : 's') + ' \u00B7 \u25C6 ' + run.got.cr + ' \u00B7 seals ' + (S.player.seals || 0) + '</span></div>';
    var top = document.getElementById('dtopline'); if (top) top.textContent = (here ? here.name.toUpperCase() : '') + ' \u00B7 EXPLORED ' + pr.pct + '%';
    var bar = document.getElementById('dtopbar'); if (bar) bar.style.width = pr.pct + '%';
    bindDunButtons(run);
  }
  function dunLayout(smooth) {
    var vw = document.getElementById('dtview'), inner = document.getElementById('dtinner'); if (!vw || !inner) return;
    var run = S.dungeon, cave = E.dungeonCave(S), width = vw.clientWidth || 360, height = vw.clientHeight || 320, sc = width / (11 * DT);
    var mw = cave.W * DT * sc, mh = cave.H * DT * sc;
    var tx = width / 2 - (run.x + 0.5) * DT * sc, ty = height / 2 - (run.y + 0.5) * DT * sc;
    tx = mw <= width ? (width - mw) / 2 : Math.min(0, Math.max(width - mw, tx));
    ty = mh <= height ? (height - mh) / 2 : Math.min(0, Math.max(height - mh, ty));
    inner.style.transition = smooth ? 'transform .16s linear' : 'none';
    inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')';
    var hero = document.getElementById('dthero'); if (hero) walkerPos(hero, run.x, run.y);
  }
  function dunNote(txt, cls) {
    var el = document.getElementById('dtnote'); if (!el) return;
    el.className = 'dtnote show ' + (cls || ''); el.innerHTML = txt;
    clearTimeout(ui.dnoteT); ui.dnoteT = setTimeout(function () { el.className = 'dtnote'; }, 2600);
  }
  function dunAfterStep(r) {
    var run = S.dungeon;
    if (r.error) { toast(r.error); return true; }
    if (r.blocked) { buzz(10); return true; }
    if (r.locked) { buzz([30, 30, 30]); dunNote(GI('padlock', '#ff6a8a', 16) + ' Sealed by the Gate\u2019s sigil. It must be somewhere in here.', 'warn'); return true; }
    if (r.exit) {
      if (run.crimson) { dunNote('The Crimson Seal holds the way out shut. Beat the boss to break it.', 'warn'); return true; }
      confirmBox('Leave ' + E.GATES[run.gi].name + '? You keep what you found, but the run ends and the energy is spent.', 'Leave Gate', function () {
        var sm = E.dungeonLeave(S); if (sm && sm.error) { toast(sm.error); return; } save(); closeDungeon(); render(); if (sm) toast('Left after exploring ' + sm.explored + '% of the Gate. +' + sm.cr + ' crystals on the way.');
      }, true);
      return true;
    }
    if (r.battle) {
      save(); stopDunWalk();
      if (r.obj && r.obj.t === 'boss') { sfx('boss'); buzz([80, 60, 160]); }
      var b = r.battle;
      setTimeout(function () { closeDungeon(); startBattleUi({ battle: b }); }, r.obj ? 120 : 260);
      if (!r.obj) { var vw = document.getElementById('dtview'); if (vw) vw.classList.add('ambush'); }
      return true;
    }
    var res = r.result, stop = false;
    if (res) {
      save(); stop = true;
      if (res.kind === 'pick') { sfx('coin'); dunNote(GI('sparkle', '#ffd36a', 16) + ' Found ' + (res.name === 'crystals' ? '\u25C6 ' + res.n + ' crystals' : res.mp ? 'Ether Moss: +50% MP' : (res.n > 1 ? res.n + ' ' : 'a ') + esc(res.name))); }
      else if (res.kind === 'key') { sfx('gate'); buzz(60); dunNote(GI('key', '#ffd36a', 16) + ' You found the Gate\u2019s sigil. A sealed door somewhere will open now.', 'gold'); }
      else if (res.kind === 'treasure') { sfx('chest'); dunNote(GI('open-treasure-chest', '#ffd36a', 16) + ' +\u25C6 ' + res.cr + (res.potion ? ' \u00B7 +1 potion' : '') + (res.item ? ' \u00B7 ' + esc(res.item.name) : ''), 'gold'); if (res.item) toast('Found ' + res.item.name + '!'); }
      else if (res.kind === 'rest') { sfx('heal'); dunNote(GI('campfire', '#5fd38a', 16) + ' You rest by the fire. +' + res.hp + ' HP, +' + res.mp + ' MP. Your Mythos recover too.', 'green'); }
      else if (res.kind === 'shrine') { sfx('heal'); dunNote(GI('star-swirl', '#7fe8ff', 16) + ' <b>' + esc(res.bless.name) + '</b>: ' + esc(res.bless.text), 'cyan'); }
    }
    if (r.cracked) { sfx('gate'); buzz([40, 30, 90]); dunMarks(run); dunStats(run); clearTimeout(ui.ddrawT); dunDraw(run); dunNote('The cracked wall crumbles away. A hidden room!', 'gold'); return true; }
    if (r.opened) { sfx('door'); dunNote(GI('padlock', '#5fd38a', 16) + ' The sigil glows and the door grinds open.', 'green'); }
    if (r.newRoom) { if (!res) dunNote(esc(r.newRoom.name)); }
    if (r.bossRoom) { stop = true; sfx('boss'); buzz([60, 40, 120]); dunNote(run.final ? 'Light pours from something enormous at the far end.' : 'The air turns heavy. Something huge is waiting in here.', 'warn'); }
    if (r.toll) dunNote('The Rule of Toll takes ' + r.toll + ' HP.', 'warn');
    return stop;
  }
  function stopDunWalk() { clearTimeout(ui.dwalkT); ui.dwalkT = null; }
  function dunRefresh(smooth) { var run = S.dungeon; if (!run) return; dunDraw(run); dunMarks(run); dunStats(run); dunLayout(smooth); }
  function dunStep(dx, dy) {
    var run = S.dungeon; if (!run || ui.battle) return true;
    var hero = document.getElementById('dthero'), r = E.dungeonStep(S, dx, dy);
    faceEl(hero, run.dir);
    if (r.moved && hero) stepAnim(hero);
    if (r.moved) { dunMarks(run); dunStats(run); dunLayout(true); clearTimeout(ui.ddrawT); ui.ddrawT = setTimeout(function () { if (S.dungeon) dunDraw(S.dungeon); }, 40); }
    var stop = dunAfterStep(r);
    if (r.moved && !stop) { if (run.steps % 8 === 0) save(); }
    return stop;
  }
  function dunPassable(cave, run, x, y) {
    var c = (cave.rows[y] || '').charAt(x); if (!c || c === '#') return false;
    if (!E.dungeonSeen(S, x, y)) return false;
    var o = E.dungeonObjAt(S, x, y);
    return !o || o.t === 'item' || o.t === 'key' || (o.t === 'door' && run.key);
  }
  function dunWalkTo(tx, ty) {
    stopDunWalk();
    var run = S.dungeon, cave = E.dungeonCave(S);
    var target = E.dungeonObjAt(S, tx, ty), goal = [tx, ty], bump = null;
    if (!dunPassable(cave, run, tx, ty)) {
      // tapping a chest, camp, shrine, foe, door or the way out walks next to it and then steps in
      if (!target || !E.dungeonSeen(S, tx, ty)) return;
      bump = [tx, ty]; goal = null;
    }
    var prev = {}, q = [[run.x, run.y]], seen = {}, end = null; seen[run.x + ',' + run.y] = 1;
    while (q.length) {
      var c = q.shift();
      if (goal && c[0] === goal[0] && c[1] === goal[1]) { end = c; break; }
      if (bump && Math.abs(c[0] - bump[0]) + Math.abs(c[1] - bump[1]) === 1) { end = c; break; }
      [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(function (d) { var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny; if (seen[k] || !dunPassable(cave, run, nx, ny)) return; seen[k] = 1; prev[k] = c; q.push([nx, ny]); });
    }
    if (!end) return;
    var path = [], cur = end;
    while (!(cur[0] === run.x && cur[1] === run.y)) { var pv = prev[cur[0] + ',' + cur[1]]; path.unshift([cur[0] - pv[0], cur[1] - pv[1]]); cur = pv; }
    if (bump) path.push([bump[0] - end[0], bump[1] - end[1]]);
    var i = 0;
    (function next() { if (i >= path.length || !document.getElementById('dtview') || !S.dungeon) return; var stop = dunStep(path[i][0], path[i][1]); i++; if (!stop) ui.dwalkT = setTimeout(next, 150); })();
  }
  function bindDunButtons(run) {
    if (!dunEl) return;
    Array.prototype.forEach.call(dunEl.querySelectorAll('[data-x]'), function (el) {
      el.onclick = function (ev) {
        ev.stopPropagation();
        var x = el.getAttribute('data-x');
        if (x === 'dpotion') { if (E.dungeonPotion(S)) { save(); sfx('heal'); dunStats(S.dungeon); } }
        else if (x === 'dspring') { var rs = E.useField(S, 'spring'); if (rs.error) toast(rs.error); else { save(); sfx('heal'); toast('Healing Spring: back to full strength.'); dunStats(S.dungeon); } }
        else if (x === 'dleave' && S.dungeon && S.dungeon.crimson) toast('The Crimson Seal holds the entrance shut. Beat the boss to break it.');
        else if (x === 'dleave') confirmBox('Leave ' + E.GATES[S.dungeon.gi].name + '? You keep what you found, but the run ends and the energy is spent.', 'Leave Gate', function () {
          var sm = E.dungeonLeave(S); if (sm && sm.error) { toast(sm.error); return; } save(); closeDungeon(); render(); if (sm) toast('Left after exploring ' + sm.explored + '% of the Gate. +' + sm.cr + ' crystals on the way.');
        }, true);
      };
    });
  }
  function openDungeon() {
    if (ui.battle) return;
    E.dungeonResume(S);
    var run = S.dungeon;
    if (!run) { closeDungeon(); render(); return; }
    var g = E.GATES[run.gi], cave = E.dungeonCave(S), pr = E.dungeonProgress(S), rule = E.dungeonRule(S), here = E.dungeonHere(S);
    if (dunEl && !dunEl.parentNode) dunEl = null;
    if (!dunEl) { dunEl = document.createElement('div'); dunEl.className = 'dungeon'; document.body.appendChild(dunEl); }
    var gc = run.final ? '#ffd36a' : run.crimson ? '#ff3b4a' : run.hollow ? '#9a8cff' : g.color;
    dunEl.style.setProperty('--gc', gc);
    dunEl.classList.toggle('crimson', !!run.crimson); dunEl.classList.toggle('hollow', !!run.hollow); dunEl.classList.toggle('final', !!run.final);
    var title = run.final && window.finalAreaName ? window.finalAreaName() : g.name;
    var h = '<div class="d-top"><div class="rank-badge small">' + (run.final ? '\u2726' : E.tierNum(g.rank)) + '</div><div style="flex:1;min-width:0"><div class="gn">' + esc(title) + (run.hard ? ' <span class="hardtag">HARD</span>' : '') + (run.unstable ? ' <span class="hardtag unst">UNSTABLE</span>' : '') + '</div>' +
      '<div class="dbar"><i id="dtopbar" style="width:' + pr.pct + '%"></i></div><div class="wv" id="dtopline">' + esc((here ? here.name : '').toUpperCase()) + ' \u00B7 EXPLORED ' + pr.pct + '%</div></div>' +
      '<button class="spd" data-x="dleave">' + (run.crimson ? '\uD83D\uDD12 Sealed' : 'Leave') + '</button></div>' +
      (run.crimson ? '<div class="dtwist crimson"><b>CRIMSON SEAL</b> No leaving and no running until the boss falls. Stronger foes, bigger rewards.</div>' : '') +
      (run.hollow ? '<div class="dtwist hollow"><b>HOLLOW DEPTH</b> A second dungeon under ' + esc(g.name) + '. ' + (rule ? '<b>' + esc(rule.name) + ':</b> ' + esc(rule.text) : '') + '</div>' : '') +
      (run.unstable ? '<div class="dtwist unst"><b>UNSTABLE</b> This Gate is close to breaking. Beat its boss to seal it for good.</div>' : '') +
      '<div class="dtview" id="dtview"><div class="dtinner" id="dtinner" style="width:' + cave.W * DT + 'px;height:' + cave.H * DT + 'px">' +
      '<canvas id="dtcanvas" width="' + cave.W * DSRC + '" height="' + cave.H * DSRC + '" style="width:' + cave.W * DT + 'px;height:' + cave.H * DT + 'px"></canvas><div id="dtmarks"></div>' +
      walkerHtml('dthero', heroWalkUrl(), run.x, run.y, run.dir || 'up', '', 'herow') + '</div>' +
      '<div class="dpad mdpad dtpad"><button class="btn" data-dt="0,-1">\u25B2</button><button class="btn" data-dt="-1,0">\u25C0</button><button class="btn" data-dt="1,0">\u25B6</button><button class="btn" data-dt="0,1">\u25BC</button></div>' +
      '<div class="dtnote" id="dtnote"></div></div>' +
      '<div id="dstatbox"></div>' +
      // v7.8.2: after a few clears the help shrinks to one line, so the map can take the room
      ((E._i && E._i.tallyGet ? E._i.tallyGet(S, 'clears') : 0) >= 3 ? '<div class="muted tiny center dhelp1">Find the boss. HP and MP carry through the run.</div>' :
      '<div class="muted small center dhelp">Explore to find the boss. Wild Mythos hide in the dark and on rough ground. Things glint on the floor. Chests, a rest camp and sometimes a shrine wait in the side chambers. HP and MP carry through the whole run.</div>');
    dunEl.innerHTML = '<div class="dwrap">' + h + '</div>';
    var vw = document.getElementById('dtview');
    vw.onclick = function (ev) {
      if (ev.target.closest && ev.target.closest('.dtpad')) return;
      var r = vw.getBoundingClientRect(), mm = /translate\(([-\d.]+)px,\s*([-\d.]+)px\) scale\(([\d.]+)\)/.exec(document.getElementById('dtinner').style.transform || ''); if (!mm) return;
      var tx = Math.floor((ev.clientX - r.left - +mm[1]) / (+mm[3] * DT)), ty = Math.floor((ev.clientY - r.top - +mm[2]) / (+mm[3] * DT));
      dunWalkTo(tx, ty);
    };
    Array.prototype.forEach.call(vw.querySelectorAll('[data-dt]'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); stopDunWalk(); var d = b.getAttribute('data-dt').split(','); dunStep(+d[0], +d[1]); }; });
    dunRefresh(false);
    setTimeout(function () { dunLayout(false); }, 30);
    moodMusic();
    tutMaybe(['dungeon'], 500, true);
  }
  function closeDungeon() { stopDunWalk(); if (dunEl) { dunEl.remove(); dunEl = null; } }

  ACTIONS.enterhard = function (i) {
    var g = E.GATES[+i];
    if (S.dungeon) { if (S.dungeon.gi === +i) openDungeon(); else toast('You are still inside ' + E.GATES[S.dungeon.gi].name + '. Finish or leave it first.'); return; }
    if (S.player.energy < E.hardCost(g)) { toast('Not enough energy. Finish quests to earn more.'); return; }
    confirmBox('Enter ' + g.name + ' on Hard? Enemies are tougher and every foe has an element.', 'Enter on Hard', function () { startDungeonUi(E.startDungeon(S, +i, true)); });
  };
  function taleModal(i, onDone) {
    var t = E.GATE_TALES[i], g = E.GATES[i]; if (!t) { if (onDone) onDone(); return; }
    var page = 0, per = 2, pages = Math.ceil(t.text.length / per);
    var o = openModal('<div class="panel tale" style="--gc:' + g.color + '"></div>', { top: true });
    function draw() {
      var lines = t.text.slice(page * per, page * per + per).map(function (l) {
        var sys = /^\[.*\]$/.test(l.trim());
        return '<p class="' + (sys ? 'sysline' : '') + '">' + esc(l.replace('{name}', S.player.name)) + '</p>';
      }).join('');
      o.querySelector('.tale').innerHTML = '<div class="tale-art">' + artImg(monsterSprite({ sprite: 'b' + i, el: g.el, lvl: g.lvl ? g.lvl[1] : 30 }), 110) + '</div>' +
        '<div class="eyebrow center">' + esc(g.name.toUpperCase()) + '</div><div class="tale-t">' + esc(t.title) + '</div><div class="tale-body">' + lines + '</div>' +
        '<div class="row" style="margin-top:12px"><span class="muted small">' + (page + 1) + ' / ' + pages + '</span><span class="spacer"></span>' +
        '<button class="btn" data-x="next">' + (page < pages - 1 ? 'Next' : onDone ? 'Enter the Gate' : 'Close') + '</button></div>';
      o.querySelector('[data-x=next]').onclick = function () {
        if (page < pages - 1) { page++; draw(); return; }
        closeModal(o); if (onDone) onDone();
      };
    }
    draw();
  }
  ACTIONS.tale = function (i) { taleModal(+i); };

  // v5.9 Legend Hunts replace the old Mythos Trials: every legendary is tracked down in five steps and never left to chance
  function legendsView() {
    var p = S.player, list = E.legendInfo ? E.legendInfo(S) : [], h = energyLine();
    save();
    h += '<div class="note">' + GI('dragon-head', '#ffd36a', 18) + '<span>Legendary Mythos are never found by chance. Hear the rumor, find its signs, prove yourself at its Gate, make an offering, then face it in its lair. Wear it down and throw a Binding Seal: winning alone won\u2019t bind it. If it gets away, its lair stays open.</span></div>';
    var known = list.filter(function (x) { return x.known || x.done; }), unknown = list.filter(function (x) { return !x.known && !x.done; });
    known.sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || a.hunt.lvl - b.hunt.lvl; }).forEach(function (x) {
      var d = x.def, nm = d.name.split(',')[0];
      h += '<div class="card trial legend" style="--gc:' + d.color + '"><div class="row">' + artImg(spiritArt(x.id, x.done ? 0 : 2), 84) +
        '<div style="flex:1;min-width:0"><div class="eyebrow">' + (x.done ? 'LEGEND BOUND' : 'LEGEND HUNT \u00B7 STEP ' + Math.min(5, x.step + 1) + ' OF 5') + '</div><div class="ct">' + esc(nm) + '</div>' +
        '<div class="small">' + rarChip(d.rarity) + ' ' + elName(d.el) + ' \u00B7 ' + esc(x.regionName) + '</div>' +
        (x.done ? '' : '<div class="small muted" style="margin-top:3px">\u201C' + esc(x.rumor) + '\u201D</div>') + '</div></div>';
      if (!x.done) {
        h += '<div class="lh-steps">' + x.steps.map(function (st) {
          return '<div class="small" style="margin-top:4px;' + (st.cur ? '' : 'opacity:.7') + '">' + (st.done ? '<span class="green">\u2713</span> ' : st.cur ? '<span class="gold">\u25B6</span> ' : '<span class="muted">\u25CB</span> ') + '<b>' + esc(st.name) + '.</b> ' + esc(st.text) + '</div>';
        }).join('') + '</div>';
        if (x.step >= 2) h += '<div class="tiny muted" style="margin-top:6px">Signs: ' + esc(x.signs) + '</div>';
        if (x.step === 3) h += '<div class="btns" style="margin-top:8px"><button class="btn block gold" data-act="lgoffer" data-arg="' + x.id + '"' + (x.canOffer ? '' : ' disabled') + '>Make the offering \u00B7 \u25C6 ' + x.offering.cr + ' + ' + x.offering.seals + ' seals</button></div>';
        if (x.step === 4) h += '<div class="btns" style="margin-top:8px"><button class="btn block gold" data-act="lgfight" data-arg="' + x.id + '"' + (x.canFight ? '' : ' disabled') + '>' + (x.inLair ? 'Face ' + esc(nm) + ' \u00B7 \u03DF 15' : 'Travel to ' + esc(x.regionName) + ' first') + '</button></div>' + (x.tries ? '<div class="tiny muted center">Tries so far: ' + x.tries + '</div>' : '');
      }
      h += '</div>';
    });
    if (unknown.length) {
      var nx = unknown.slice().sort(function (a, b) { return a.hunt.lvl - b.hunt.lvl; })[0];
      h += '<div class="card center muted"><div class="ct">' + unknown.length + ' legend' + (unknown.length === 1 ? '' : 's') + ' still unheard of</div><div class="small">The next rumor reaches ' + esc(nx.hunt.town) + ' when you reach Lv ' + E.showLv(nx.hunt.lvl) + (nx.hunt.land ? ' and open ' + esc(E.LANDS[nx.hunt.land].name) : '') + '.</div></div>';
    }
    return h;
  }
  ACTIONS.lgoffer = function (id) {
    var x = E.legendInfo(S).filter(function (y) { return y.id === id; })[0]; if (!x) return;
    confirmBox('Make the offering for ' + x.def.name.split(',')[0] + '? It costs ' + x.offering.cr + ' crystals and ' + x.offering.seals + ' Binding Seals.', 'Offer', function () {
      var r = E.legendOffer(S, id); if (r.error) return toast(r.error);
      save(); render(); toast('The offering is made. Now find its lair.');
    }, false);
  };
  ACTIONS.lgfight = function (id) { var r = E.legendChallenge(S, id); if (r.error) return toast(r.error); save(); startBattleUi(r); };

  function contractsView() {
    var p = S.player, h = energyLine();
    h += '<div class="note">' + GI('scroll-quill', '#ff9a4a', 18) + '<span>Short jobs that pay in <b class="shard">Forge Shards</b> for gear upgrades. The board changes every day. Your first run of each contract today pays 50% more shards.</span></div>';
    E.contractBoard(S).forEach(function (c) {
      var x = E.ELEMENTS[c.el], r = c.reward, g = E.GATES[c.gate];
      h += '<div class="card contract" style="--gc:' + x.color + '"><div class="row"><div class="c-ic">' + GI(c.icon, x.color, 30) + '</div>' +
        '<div style="flex:1;min-width:0"><div class="eyebrow">' + esc(E.CONTRACT_TYPES[c.type].name.toUpperCase()) + (c.firstToday ? ' \u00B7 <span class="green">BONUS</span>' : '') + '</div><div class="ct">' + esc(g.name) + '</div>' +
        '<div class="muted small">' + esc(c.desc) + '</div><div class="small" style="margin-top:3px">' + elName(c.el) + ' \u00B7 <span class="shard">\u2B22 ' + Math.round(r.shards * (c.firstToday ? 1.5 : 1)) + '</span> \u00B7 <span class="gold">\u25C6 ' + r.cr + '</span> \u00B7 +' + r.xp + ' XP</div></div>' +
        '<button class="btn small" data-act="contract" data-arg="' + c.id + '"' + (p.energy < c.cost ? ' disabled' : '') + '>Start<br>\u03DF ' + c.cost + '</button></div></div>';
    });
    h += elementGuide();
    return h;
  }
  ACTIONS.contract = function (id) { startBattleUi(E.startContract(S, id)); };

  function arenaPanel() {
    var st = E.duelState(S), recs = Object.keys(st.rec || {}).map(function (k) { return st.rec[k]; });
    return '<div class="panel arena"><div class="ptitle">Arena \u00B7 Friend Duels<small>Swap codes with a friend to fight each other\u2019s hero and party</small></div>' +
      '<div class="muted small">Your code holds only your hero\u2019s name, level, portrait, stats and up to 3 party Mythos. Rewards for the first ' + E.DUEL_REWARDS + ' wins each day (' + Math.max(0, E.DUEL_REWARDS - st.paid) + ' left today).</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn small" data-act="duelshare">Share my code</button><button class="btn small gold" data-act="duelfight">Fight a friend</button></div>' +
      (recs.length ? '<div class="small" style="margin-top:8px">' + recs.map(function (r) { return '<div class="row"><span style="flex:1">' + esc(r.name) + '</span><span class="green">' + r.w + ' won</span>&nbsp;\u00B7&nbsp;<span class="red">' + r.l + ' lost</span></div>'; }).join('') + '</div>' : '') + '</div>';
  }
  ACTIONS.duelshare = function () {
    var code = E.duelCode(S, portraitId()); save();
    var shared = false; try { if (Native && typeof Native.shareText === 'function') { Native.shareText('Fight me in Ascend! Open Hunt > Arena > Fight a friend and paste this code:\n' + code); shared = true; } } catch (e) { }
    copyText(code); toast(shared ? 'Code copied too. Send it to your friend.' : 'Duel code copied. Send it to your friend.');
  };
  ACTIONS.duelfight = function () {
    var o = openModal('<div class="panel"><div class="ptitle">Fight a Friend<small>Paste the code your friend sent</small></div><div class="field"><textarea id="dc" rows="4" placeholder="ASCEND-DUEL..."></textarea></div>' +
      '<div class="btns"><button class="btn ghost small" data-x="paste">Paste</button><button class="btn" data-x="go">Fight</button><button class="btn ghost" data-x="no">Cancel</button></div></div>', { top: true });
    var ta = o.querySelector('#dc');
    o.querySelector('[data-x=paste]').onclick = function () { try { var c = Native ? Native.readClipboard() : ''; if (c) ta.value = c; } catch (e) { } };
    o.querySelector('[data-x=no]').onclick = function () { closeModal(o); };
    o.querySelector('[data-x=go]').onclick = function () {
      var r = E.startFriendDuel(S, ta.value); if (r.error) return toast(r.error);
      closeModal(o); startBattleUi(r);
    };
  };
  // v7.6: the Endless Spire
  function towerPanel() {
    if (!E.towerInfo) return '';
    var x = E.towerInfo(S), ec = (E.ELEMENTS[x.el] || {}).color || '#9fd8ff';
    var h = '<div class="panel tower" style="--gc:' + ec + '"><div class="ptitle">Endless Spire<small>Best floor ' + x.best + '</small></div>';
    if (x.locked) return h + '<div class="center muted small">The Spire opens at Lv ' + E.showLv(x.unlockLvl) + '.</div></div>';
    var rw = function (r) { var bits = ['\u25C6 ' + r.cr]; if (r.shards) bits.push('<span class="shard">\u2B22 ' + r.shards + '</span>'); if (r.potion) bits.push('potion'); if (r.item) bits.push(r.item + ' gear'); if (r.title) bits.push('title \u201C' + esc(r.title) + '\u201D'); return bits.join(' \u00B7 '); };
    h += '<div class="tw-row">' + GI(x.boss ? 'dread-skull' : 'stone-tower', x.boss ? '#ff6a7a' : ec, 34) + '<div style="flex:1;min-width:0"><div class="ct">Floor ' + x.next + (x.boss ? ' \u00B7 Boss' : '') + '</div>' +
      '<div class="small">' + elBadge(x.el) + esc(x.foe) + ' \u00B7 Lv ' + E.showLv(x.level) + (x.beyond ? ' \u00B7 past the summit, foes keep growing' : '') + '</div>' +
      '<div class="small muted">First clear: ' + rw(x.reward) + '</div>' +
      (x.milestone && x.milestone !== x.next ? '<div class="small muted">Floor ' + x.milestone + ': ' + rw(x.milestoneReward) + '</div>' : '') + '</div></div>' +
      '<div class="btns"><button class="btn block gold" data-act="towerfight"' + (x.triesLeft ? '' : ' disabled') + '>Climb \u00B7 ' + x.triesLeft + ' of ' + x.tries + ' tries left today</button></div>' +
      '<div class="small muted center">No hero XP here, only first-clear rewards. A boss waits every 5th floor.</div></div>';
    return h;
  }
  ACTIONS.towerfight = function () { var r = E.startTower(S); if (r.error) return toast(r.error); save(); startBattleUi(r); };
  function arenaView() { return towerPanel() + '<div class="note">' + GI('crossed-swords', '#ff8a5c', 18) + '<span>Fight your friends here. Live Duel is real time, turn by turn. Duel codes let you fight a friend\u2019s saved team any time.</span></div>' + duelPanel() + arenaPanel(); }
  // ---------- v3.5: painted location backgrounds ----------
  // v4.9: Gates in the new lands use their own art when it exists in the app, and otherwise borrow a mainland Gate's rooms
  function sceneGi(gi) { var g = E.GATES[gi] || {}; return gi <= 9 ? gi : (window.LAND_SCENES && window.LAND_SCENES[gi] ? gi : (g.scene != null ? g.scene : 9)); }
  function bgUrl(key) {
    if (key.indexOf('dungeon:') === 0) { var dk = key.slice(8); return LIVE_ART['dungeon/' + dk + '.webp'] || 'img/dungeon/' + dk + '.webp'; }
    return LIVE_ART['bg/' + key + '.webp'] || 'img/bg/' + key + '.webp';
  }
  // v7.5: what kind of fight this is: sets the label, the accent color and the music
  function battleKind(b) {
    var boss = b.dboss || b.weekly || (b.enemies || []).some(function (e) { return e.boss && e.hp > 0; });
    if (b.god) return { k: 'god', label: 'FINAL', color: '#ffe9a0', music: 'god' };
    if (b.raid) return { k: 'raid', label: 'RAID', color: '#ff6ad5', music: 'raid' };
    if (b.legendHunt) return { k: 'legend', label: 'LEGEND', color: '#ffd36a', music: 'legend' };
    if (b.tower) return { k: boss ? 'boss' : 'gate', label: 'SPIRE', color: boss ? '#ff3b5c' : '#9fd8ff', music: boss ? 'boss' : 'gate' };
    if (b.binder) return { k: 'duel', label: 'BINDER', color: '#ffb46a', music: 'duel' };
    if (b.visitor || b.friendDuel || b.guild) return { k: 'duel', label: 'DUEL', color: '#7fd4ff', music: 'duel' };
    if (b.wild && /^Escaped/.test(b.title || '')) return { k: 'break', label: 'BREAK', color: '#ff7a4d', music: 'rift' };
    if (boss) return { k: 'boss', label: 'BOSS', color: '#ff3b5c', music: 'boss' };
    if (b.rift) return { k: 'rift', label: 'RIFT', color: '#c38bff', music: 'rift' };
    if (b.wild || b.contract || b.opening) return { k: 'wild', label: b.contract ? 'CONTRACT' : 'WILD', color: '#7dff9a', music: 'wild' };
    return { k: 'gate', label: 'GATE', color: '#5fc8ff', music: 'gate' };
  }
  // the land you are standing in, for wild fights
  var LAND_BGS = { meadow: 1, marsh: 1, glass: 1, badlands: 1, darkwood: 1, cinder: 1, coast: 1, highland: 1, dunes: 1, abyss: 1, reef: 1, saltglass: 1, cays: 1, caldera: 1, mangrove: 1, trench: 1, terrace: 1, cliffs: 1, spire: 1, crater: 1, starfall: 1, throne: 1 };
  function landBg(b) {
    try { var w = S.world || {}, z = E.worldRegion(w.y, w.x), bio = z && z.biome; if (LAND_BGS[bio]) return 'b_' + bio; } catch (e) { }
    return 'wilds';
  }
  function battleBgKey(b) {
    if (b.god) return 'b_heart';
    if (b.raid) return 'b_raid';
    if (b.visitor || b.friendDuel || b.guild) return 'b_arena';
    if (b.wild || b.binder || b.contract || b.legendHunt || b.opening) return landBg(b);
    if (b.rift) return 'rift';
    if (b.dungeon && !b.dboss) return 'dungeon:g' + sceneGi(b.dungeon.gi) + '_' + b.dungeon.lay;
    if (b.visitor) return 'square';
    if (b.contract) return 'wilds';
    return 'gate' + sceneGi(b.gate || 0);
  }
  // ---------- v3.4: cut scenes with portraits ----------
  function heroFaceUrl() { return portraitUrl(); }
  function npcFaceUrl(id) { return LIVE_ART['npcs/' + id + '.webp'] || 'img/npcs/' + id + '.webp'; }
  function playScene(npcId, lines, onDone) {
    var who0 = typeof npcId === 'object' ? npcId : null; if (who0) npcId = who0.id;
    var n = who0 || E.NPCS.filter(function (x) { return x.id === npcId; })[0] || E.visitorDef(npcId);
    if (!n || !lines || !lines.length) { if (onDone) onDone(); return; }
    var place = who0 ? { name: who0.place } : (window.NPC_PLACES || {})[npcId] || {}, i = 0, typing = null, full = '';
    var bgk = (window.NPC_PLACES || {})[npcId] ? npcId : 'square';
    var o = openModal('<div class="cs" style="--gc:' + n.color + ';background:linear-gradient(180deg, rgba(4,6,14,.15), rgba(4,6,14,.25) 55%, rgba(4,6,14,.85)), url(&quot;' + (who0 && who0.bg ? who0.bg : bgUrl(bgk)) + '&quot;) center 40% / cover, ' + (place.bg || '#0a0d1a') + '">' +
      '<div class="cs-top"><span class="cs-place">' + esc(place.name || 'Veyl Harbor Square') + '</span><button class="btn ghost small" data-x="skip">Skip</button></div>' +
      '<div class="cs-stage"><div class="cs-p cs-hero"><img src="' + heroFaceUrl() + '" alt=""></div><div class="cs-p cs-npc"><img src="' + (who0 && who0.face ? who0.face : npcFaceUrl(npcId)) + '" alt=""></div></div>' +
      '<div class="cs-box"><div class="cs-name"></div><div class="cs-text"></div><div class="cs-next">\u25BC</div></div></div>', { top: true, sticky: true, cls: 'cs-wrap' });
    var root = o.querySelector('.cs'), nameEl = o.querySelector('.cs-name'), textEl = o.querySelector('.cs-text');
    function finish() { if (typing) { clearInterval(typing); typing = null; } closeModal(o); if (onDone) onDone(); }
    function show() {
      var L = lines[i], who = L[0];
      root.classList.toggle('h-on', who === 'h'); root.classList.toggle('n-on', who === 'n'); root.classList.toggle('x-on', who === '*');
      nameEl.textContent = who === 'h' ? (S.player.name || 'Hunter') : who === 'n' ? n.name : '';
      nameEl.className = 'cs-name ' + (who === 'h' ? 'left' : who === 'n' ? 'right' : 'none');
      full = L[1].replace(/^"|"$/g, ''); textEl.textContent = ''; textEl.classList.toggle('narr', who === '*');
      var k = 0; if (typing) clearInterval(typing);
      root.classList.remove('waiting');
      typing = setInterval(function () { k += 2; textEl.textContent = full.slice(0, k); if (k % 4 === 0) sfx('talk'); if (k >= full.length) { clearInterval(typing); typing = null; root.classList.add('waiting'); } }, 22);
    }
    root.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-x=skip]')) { finish(); return; }
      if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; root.classList.add('waiting'); return; }
      i++; if (i >= lines.length) finish(); else show();
    });
    show();
  }
  function sceneFor(qid, part) { var sc = (window.NPC_SCENES || {})[qid]; return sc ? sc[part] : null; }

  ACTIONS.npc = function (id) {
    var x = E.npcQuest(S, id); if (!x) return;
    var n = x.npc;
    if (E._i.plv(S) < n.lvl) { toast(n.name + ' is not in town yet. Come back at Lv ' + E.showLv(n.lvl) + '.'); return; }
    var body = '<div class="npc-head"><img class="npc-face" src="' + npcFaceUrl(n.id) + '" width="64" height="64" alt=""><div><div class="ct">' + esc(n.name) + '</div><div class="muted small">' + esc(n.title) + '</div></div></div>';
    var btn = '';
    if (x.dailyDone) body += '<p class="talk">' + esc(n.greet) + '</p><p class="muted small center">Today\'s quest is done. ' + esc(n.name.split(' ')[0]) + ' will have a new one in ' + fmtLeftShort(x.next - Date.now()) + '.</p>';
    else if (x.finished) body += '<p class="talk">' + esc(n.greet) + '</p><p class="muted small center">You have finished every side quest ' + esc(n.name.split(' ')[0]) + ' has for now.</p>';
    else {
      var q = x.q, rw = q.reward;
      body += '<p class="talk">' + esc(x.st.on ? q.ask : n.greet) + '</p>' + (x.st.on ? '' : '<p class="talk">' + esc(q.ask) + '</p>') +
        '<div class="sq">' + (x.daily ? '<div class="eyebrow">DAILY QUEST \u00B7 RESETS WITH YOUR DAY</div>' : '') + '<div class="row"><b>' + esc(q.title) + '</b><span class="spacer"></span><span class="small">' + (x.st.on || /level|spirits|streak|gate/.test(q.goal.t) ? x.have + ' / ' + x.need : 'Not started') + '</span></div>' +
        '<div class="bar sp"><i style="width:' + (x.need ? x.have / x.need * 100 : 0) + '%"></i></div>' +
        '<div class="small muted" style="margin-top:6px">Reward: ' + [rw.cr ? '\u25C6 ' + rw.cr : '', rw.xp ? '+' + rw.xp + ' XP' : '', rw.shards ? '\u2B22 ' + rw.shards : '', rw.potions ? rw.potions + ' potion' + (rw.potions > 1 ? 's' : '') : '', rw.tonics ? rw.tonics + ' tonic' + (rw.tonics > 1 ? 's' : '') : '', rw.item ? rw.item + ' gear' : ''].filter(Boolean).join(' \u00B7 ') + '</div></div>';
      btn = x.ready ? '<button class="btn block gold" data-x="claim">Turn in</button>' : !x.st.on ? '<button class="btn block" data-x="accept">Accept</button>' : '';
      if (x.st.on && !x.ready && sceneFor(q.id, 'intro')) btn += '<button class="btn ghost" data-x="replay">Replay scene</button>';
    }
    var o = openModal('<div class="panel npcm" style="--gc:' + n.color + '">' + body + '<div class="btns" style="margin-top:10px">' + btn + '<button class="btn ghost" data-x="close">Close</button></div></div>', { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); };
    var a = o.querySelector('[data-x=accept]'); if (a) a.onclick = function () {
      closeModal(o);
      playScene(id, sceneFor(x.q.id, 'intro'), function () { E.acceptNpc(S, id); save(); render(); toast((x.daily ? 'Daily quest accepted: ' : 'Side quest accepted: ') + x.q.title); });
    };
    var rp = o.querySelector('[data-x=replay]'); if (rp) rp.onclick = function () { closeModal(o); playScene(id, sceneFor(x.q.id, 'intro'), function () { ACTIONS.npc(id); }); };
    var c = o.querySelector('[data-x=claim]'); if (c) c.onclick = function () {
      closeModal(o);
      playScene(id, sceneFor(x.q.id, 'outro'), function () { claimNow(); });
    };
    function claimNow() {
      var r = E.claimNpc(S, id); if (!r) return;
      save(); render(); buzz(50);
      sysMsg('[ ' + r.npc + ' ]', 'QUEST COMPLETE', '<i>' + esc(r.done) + '</i><br><br>' + [r.cr ? '\u25C6 +' + r.cr : '', r.xp ? '+' + r.xp + ' XP' : '', r.shards ? '\u2B22 +' + r.shards : '', r.potions ? '+' + r.potions + ' potions' : '', r.tonics ? '+' + r.tonics + ' tonics' : ''].filter(Boolean).join(' \u00B7 ') +
        (r.item ? '<div class="loot">' + itemRowHtml(r.item, false) + '</div>' : ''));
      handleEvents(r.events || []); checkProgress();
    }
  };

  // ---------- v7.0: the connected world map ----------
  // The map is far too big for one picture, so a canvas draws only the tiles around you, from placeholder tiles
  // painted here in code (one look per biome). Towns are their own painted pictures, set into the map where they stand.
  var BIOME_PAL = {
    meadow: { g: '#86b85c', t: '#4f9a3c', tr: '#2f6b34', tree: 'oak', w: '#2f6fa8', p: '#d1bd8e', r: '#8d8578' },
    marsh: { g: '#6f8a6a', t: '#4c6e50', tr: '#3d5a40', tree: 'dead', w: '#355a6a', p: '#a49e84', r: '#7a7a74' },
    glass: { g: '#b9c8b0', t: '#8fb0a8', tr: '#7fd0e8', tree: 'crystal', w: '#3a8ab0', p: '#dad6c6', r: '#9aa8b4' },
    badlands: { g: '#b98a5e', t: '#9a6a44', tr: '#7a4e34', tree: 'rock', w: '#4a7a90', p: '#d8b890', r: '#8a5a3e' },
    darkwood: { g: '#4a5a46', t: '#344a36', tr: '#1e2e24', tree: 'dark', w: '#263a4a', p: '#7a7468', r: '#55524e' },
    cinder: { g: '#6a5a54', t: '#594844', tr: '#3a2e2c', tree: 'rock', w: '#9a3a1e', p: '#9a8a80', r: '#4a3e3a' },
    coast: { g: '#9cb882', t: '#6a9a64', tr: '#2e5a3e', tree: 'pine', w: '#2a6a96', p: '#e0d6b4', r: '#8a8a84' },
    highland: { g: '#8aa06a', t: '#6a8a54', tr: '#2e5a3a', tree: 'pine', w: '#3a6a8a', p: '#b8ae96', r: '#8a8070' },
    dunes: { g: '#e4cc92', t: '#cfae6e', tr: '#4a8a4a', tree: 'palm', w: '#3a9ab0', p: '#f0dcae', r: '#b8945e' },
    abyss: { g: '#4c4c5c', t: '#3a3a4c', tr: '#22222e', tree: 'rock', w: '#0e0e1c', p: '#7a7a88', r: '#3a3a46' },
    reef: { g: '#e8dcae', t: '#9ac88a', tr: '#e07a8a', tree: 'coral', w: '#1e88b8', p: '#f2e6c2', r: '#c8b08a' },
    saltglass: { g: '#dce6e6', t: '#a8c8c8', tr: '#bfe8f4', tree: 'crystal', w: '#2a7aa8', p: '#eef2f2', r: '#a8b8c0' },
    cays: { g: '#a8b88c', t: '#7a9a6a', tr: '#3a6a4a', tree: 'palm', w: '#2a5a80', p: '#d4ccaa', r: '#7a7a80' },
    caldera: { g: '#7a5a4a', t: '#6a4a3a', tr: '#3a2a24', tree: 'rock', w: '#2a5a7a', p: '#a08a78', r: '#5a3a30' },
    mangrove: { g: '#5a7a56', t: '#456a48', tr: '#2a4a34', tree: 'dark', w: '#1e4a4a', p: '#8a8470', r: '#5a6058' },
    trench: { g: '#c8d0b4', t: '#8aa88a', tr: '#3a6a6a', tree: 'palm', w: '#173e74', p: '#e0dcc8', r: '#7a8a90' },
    terrace: { g: '#a8c890', t: '#80a86a', tr: '#4a7a4a', tree: 'oak', w: '#cfe0f4', p: '#dcd6c4', r: '#9aa0a8', sky: 1 },
    cliffs: { g: '#9aa48a', t: '#7a8a6a', tr: '#4a5a4a', tree: 'pine', w: '#c8daf0', p: '#c4bca8', r: '#7a7a7a', sky: 1 },
    spire: { g: '#e6ecf2', t: '#c8d4e0', tr: '#3a5a5a', tree: 'pine', w: '#d8e6f6', p: '#f4f6fa', r: '#a8b4c4', sky: 1, snow: 1 },
    crater: { g: '#a8846a', t: '#8a6a54', tr: '#5a3a2a', tree: 'rock', w: '#e0d4c8', p: '#c8a888', r: '#7a5444', sky: 1 },
    starfall: { g: '#5a5a74', t: '#46466a', tr: '#9a9aff', tree: 'crystal', w: '#2a2a4a', p: '#8a8aa4', r: '#4a4a5e', sky: 1 },
    throne: { g: '#8a94a0', t: '#6a7484', tr: '#3a4a5a', tree: 'pine', w: '#b8c4dc', p: '#aab0ba', r: '#6a7080', sky: 1 }
  };
  var tileCache = {};
  function hx(c, k) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; k = k || 0; function f(v) { return Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); } return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
  function tileArt(biome, ch, v) {
    var key = biome + ch + v; if (tileCache[key]) return tileCache[key];
    var T = 40, c = document.createElement('canvas'); c.width = T; c.height = T;
    var x = null; try { x = c.getContext('2d'); } catch (e) { } if (!x || !x.fillRect) return (tileCache[key] = c);
    var P = BIOME_PAL[biome] || BIOME_PAL.meadow, rnd = (function (sd) { return function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; })(v * 977 + ch.charCodeAt(0) * 31 + biome.length * 7 + 1);
    function ground(col) { x.fillStyle = hx(col); x.fillRect(0, 0, T, T); for (var i = 0; i < 9; i++) { x.fillStyle = hx(col, rnd() < 0.5 ? -0.08 : 0.08); x.fillRect(rnd() * T, rnd() * T, 2 + rnd() * 3, 2 + rnd() * 2); } }
    function water(col, deep) {
      x.fillStyle = hx(col, deep ? -0.05 : 0.18); x.fillRect(0, 0, T, T);
      x.strokeStyle = hx(col, 0.35); x.lineWidth = 1.5;
      for (var i = 0; i < 3; i++) { var yy = 8 + i * 12 + rnd() * 4, xx = rnd() * 20; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + 5, yy - 3, xx + 10, yy); x.stroke(); }
      if (P.sky && deep) { x.fillStyle = 'rgba(255,255,255,.55)'; for (var j = 0; j < 3; j++) { x.beginPath(); x.arc(rnd() * T, rnd() * T, 6 + rnd() * 8, 0, 7); x.fill(); } }
    }
    function tree(kind) {
      ground(P.g);
      var tsc = [1, 0.92, 1.06, 0.97, 1.03, 0.9, 1.08, 0.95][v % 8]; x.translate(20 * (1 - tsc), 34 * (1 - tsc)); x.scale(tsc, tsc);
      x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(21, 33, 13, 5, 0, 0, 7); x.fill();
      if (kind === 'pine') {
        x.fillStyle = '#5a4030'; x.fillRect(18, 26, 5, 9);
        for (var i = 0; i < 3; i++) { x.fillStyle = hx(P.tr, i * 0.08); x.beginPath(); x.moveTo(20, 2 + i * 7); x.lineTo(7 + i, 24 + i * 3); x.lineTo(33 - i, 24 + i * 3); x.fill(); }
        if (P.snow) { x.fillStyle = '#f4f8ff'; x.beginPath(); x.moveTo(20, 2); x.lineTo(15, 11); x.lineTo(25, 11); x.fill(); }
      } else if (kind === 'palm') {
        x.strokeStyle = '#7a5a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(18, 34); x.quadraticCurveTo(24, 20, 20, 10); x.stroke();
        x.fillStyle = hx(P.tr); for (var a = 0; a < 6; a++) { x.save(); x.translate(20, 10); x.rotate(a * 1.05); x.beginPath(); x.ellipse(9, 0, 10, 3.5, 0, 0, 7); x.fill(); x.restore(); }
      } else if (kind === 'rock') {
        x.fillStyle = hx(P.r, -0.1); x.beginPath(); x.moveTo(6, 34); x.lineTo(10, 12); x.lineTo(22, 5); x.lineTo(33, 14); x.lineTo(35, 34); x.fill();
        x.fillStyle = hx(P.r, 0.15); x.beginPath(); x.moveTo(10, 12); x.lineTo(22, 5); x.lineTo(20, 30); x.lineTo(8, 32); x.fill();
      } else if (kind === 'crystal' || kind === 'coral') {
        for (var k = 0; k < 3; k++) { var cx = 10 + k * 10, hgt = 16 + rnd() * 14; x.fillStyle = hx(P.tr, k === 1 ? 0.25 : -0.05); x.beginPath(); x.moveTo(cx - 5, 34); x.lineTo(cx, 34 - hgt); x.lineTo(cx + 5, 34); x.fill(); }
      } else if (kind === 'dead') {
        x.strokeStyle = hx(P.tr, -0.2); x.lineWidth = 3; x.beginPath(); x.moveTo(20, 34); x.lineTo(20, 10); x.moveTo(20, 18); x.lineTo(10, 8); x.moveTo(20, 15); x.lineTo(30, 6); x.moveTo(20, 24); x.lineTo(28, 18); x.stroke();
        x.fillStyle = hx(P.tr, 0.1); x.beginPath(); x.arc(20, 12, 7, 0, 7); x.fill();
      } else {
        x.fillStyle = '#5a4030'; x.fillRect(17, 22, 6, 13);
        x.fillStyle = hx(P.tr, -0.1); x.beginPath(); x.arc(20, 15, 14, 0, 7); x.fill();
        x.fillStyle = hx(P.tr, kind === 'dark' ? 0.02 : 0.12); x.beginPath(); x.arc(16, 12, 8, 0, 7); x.fill();
        x.fillStyle = hx(P.tr, 0.22); x.beginPath(); x.arc(14, 9, 3.5, 0, 7); x.fill();
      }
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    // v7.8: the open ground gets small details of its own (pebbles, tufts, flowers, bare patches), so a field no
    // longer looks like one repeated square
    function detail() {
      var green = /meadow|coast|highland|terrace|cays|mangrove|marsh|darkwood|cliffs/.test(biome), k = v % 8;
      if (k === 1 || k === 5) { for (var i = 0; i < 3; i++) { x.fillStyle = hx(P.r, -0.1 + rnd() * 0.3); x.beginPath(); x.ellipse(4 + rnd() * 32, 6 + rnd() * 30, 1.6 + rnd() * 1.6, 1.1 + rnd(), 0, 0, 7); x.fill(); } }
      else if (k === 2 || k === 6) { for (var j = 0; j < 2; j++) { var tx0 = 6 + rnd() * 26, ty0 = 10 + rnd() * 24; x.strokeStyle = hx(P.t, -0.05 + rnd() * 0.1); x.lineWidth = 1.2; x.beginPath(); for (var b = 0; b < 4; b++) { x.moveTo(tx0 + b * 1.6, ty0); x.lineTo(tx0 + b * 1.6 + (rnd() - 0.5) * 3, ty0 - 4 - rnd() * 3); } x.stroke(); } }
      else if (k === 3 && green) { var fc = ['#f4e27a', '#f2a0c0', '#f4f4fa', '#b8a0f4'][Math.floor(rnd() * 4)]; for (var f = 0; f < 4; f++) { x.fillStyle = fc; x.beginPath(); x.arc(6 + rnd() * 28, 6 + rnd() * 28, 1.4, 0, 7); x.fill(); } }
      else if (k === 7) { x.fillStyle = hx(P.p, 0.05); x.globalAlpha = 0.35; x.beginPath(); x.ellipse(20, 20, 10 + rnd() * 6, 6 + rnd() * 4, rnd() * 3, 0, 7); x.fill(); x.globalAlpha = 1; }
    }
    if (ch === '.' || ch === 'H') { ground(P.g); if (ch === '.') detail(); }
    else if (ch === 'g') {
      // v7.8: Mythos grass is deeper and darker than the open ground, thick with blades in three shades
      var gb = /dunes|reef|saltglass|trench|spire/.test(biome) ? hx(P.t, -0.06) : hx(P.t, -0.26);
      x.fillStyle = gb; x.fillRect(0, 0, T, T);
      for (var n0 = 0; n0 < 8; n0++) { x.fillStyle = hx(P.t, -0.34 - rnd() * 0.12); x.fillRect(rnd() * T, rnd() * T, 3 + rnd() * 4, 2 + rnd() * 2); }
      var rows = 3, per = 5;
      for (var r0 = 0; r0 < rows; r0++) for (var i = 0; i < per; i++) {
        var gx = -2 + i * 9 + rnd() * 5 + (r0 % 2) * 4, gy = 4 + r0 * 12 + rnd() * 4, hgt = 9 + rnd() * 5, sh = [0.06, -0.08, -0.2][(i + r0 + v) % 3] + rnd() * 0.05;
        x.fillStyle = hx(P.t, sh); x.beginPath(); x.moveTo(gx, gy + hgt); x.lineTo(gx + 2, gy + 1); x.lineTo(gx + 4, gy + hgt - 3); x.lineTo(gx + 6, gy - 1); x.lineTo(gx + 8, gy + hgt - 2); x.lineTo(gx + 10, gy + 2); x.lineTo(gx + 11, gy + hgt); x.fill();
        if (rnd() < 0.35) { x.fillStyle = hx(P.t, 0.25); x.fillRect(gx + 5.5, gy - 1, 1.2, 2.5); }
      }
      if (v % 4 === 2 && /meadow|highland|coast|terrace|cays/.test(biome)) { x.fillStyle = '#e8d870'; for (var s2 = 0; s2 < 3; s2++) { x.beginPath(); x.arc(4 + rnd() * 32, 4 + rnd() * 30, 1.2, 0, 7); x.fill(); } }
      x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, T - 4, T, 4);
    } else if (ch === '=') {
      ground(P.p); x.fillStyle = hx(P.p, -0.12); for (var j = 0; j < 5; j++) x.fillRect(rnd() * T, rnd() * T, 3, 2);
    } else if (ch === 'b') {
      water(P.w, true); x.fillStyle = '#9a6e44'; x.fillRect(0, 6, T, 28); x.fillStyle = '#6a4a2e'; for (var q = 0; q < T; q += 8) x.fillRect(q, 6, 1.5, 28); x.fillRect(0, 6, T, 2); x.fillRect(0, 32, T, 2);
    } else if (ch === '#') tree(P.tree);
    else if (ch === 'M') {
      x.fillStyle = hx(P.r, -0.15); x.fillRect(0, 0, T, T);
      for (var m = 0; m < 4; m++) { x.fillStyle = hx(P.r, (m % 2 ? 0.08 : -0.05)); x.fillRect(0, m * 10 + rnd() * 3, T, 5); }
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(rnd() * 30, 0, 3, T);
    } else if (ch === 'W') water(P.w, true);
    else if (ch === '~') water(P.w, false);
    else if (ch === '^') {
      ground(P.g); x.fillStyle = hx(P.r); x.beginPath(); x.moveTo(2, 36); x.lineTo(12, 14); x.lineTo(20, 20); x.lineTo(28, 8); x.lineTo(38, 36); x.fill();
      x.fillStyle = hx(P.r, 0.2); x.beginPath(); x.moveTo(12, 14); x.lineTo(16, 36); x.lineTo(6, 36); x.fill();
    } else if (ch === '|') {
      ground(P.p); x.fillStyle = '#3a3a44'; x.fillRect(4, 8, 4, 28); x.fillRect(32, 8, 4, 28);
      for (var bb = 0; bb < 4; bb++) { x.fillStyle = bb % 2 ? '#f4f4f4' : '#d04040'; x.fillRect(8 + bb * 6, 16, 6, 5); }
    } else ground(P.g);
    return (tileCache[key] = c);
  }
  // v7.7.1: town pictures are big (up to 12 MB each once decoded). Only the few most recently drawn are kept, so a
  // long session no longer piles up hundreds of MB of pictures and starves the rest of the game (creatures in battle
  // could go blank when the phone ran short).
  var townImgs = {}, townUse = 0, TOWN_KEEP = 12;
  function townImg(url) {
    var im = townImgs[url];
    if (im) { im.__use = ++townUse; return im; }
    im = new Image(); im.__use = ++townUse; townImgs[url] = im; im.onload = function () { renderWin(true); }; im.src = url;
    var ks = Object.keys(townImgs);
    if (ks.length > TOWN_KEEP) {
      ks.sort(function (p, q) { return townImgs[p].__use - townImgs[q].__use; });
      ks.slice(0, ks.length - TOWN_KEEP).forEach(function (k) { var o = townImgs[k]; delete townImgs[k]; o.onload = null; try { o.src = ''; } catch (e) { } });
    }
    return im;
  }
  var WIN = { c: 21, r: 27, ox: -999, oy: -999 };
  // v7.4: softer edges on the world map. Zone borders wander (value noise) so two biomes never meet on a straight line,
  // and town pictures fade out at their rim into the ground around them instead of sitting in a hard square.
  function vHash(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vNoise(x, y, s, k) {
    var gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = vHash(gx + k, gy), b = vHash(gx + 1 + k, gy), c = vHash(gx + k, gy + 1), d = vHash(gx + 1 + k, gy + 1);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  var visZ = {};
  function visZone(tx, ty, ch) {
    var key = tx + ',' + ty; if (visZ[key]) return visZ[key];
    var W = E.WORLD, z0 = E.worldRegion(ty, tx);
    var dx = (vNoise(tx, ty, 6, 11) - 0.5) * 12 + (vNoise(tx, ty, 2.5, 29) - 0.5) * 5, dy = (vNoise(tx, ty, 6, 47) - 0.5) * 12 + (vNoise(tx, ty, 2.5, 71) - 0.5) * 5;
    var wx = Math.max(0, Math.min(W.cols - 1, Math.round(tx + dx))), wy = Math.max(0, Math.min(W.rows - 1, Math.round(ty + dy)));
    var z1 = E.worldRegion(wy, wx);
    var ch1 = (W.tiles[wy] || '').charAt(wx), wall = 'MW^~';
    var z = (z1 && z0 && (z1.id === z0.id || ((z1.land || 0) === (z0.land || 0) && wall.indexOf(ch) < 0 && wall.indexOf(ch1) < 0))) ? z1 : z0;  // walls and water keep their own region's look
    return (visZ[key] = z);
  }
  var softImgs = {};
  function softTown(im, key) {
    if (softImgs[key]) return softImgs[key];
    if (!(im.complete && im.naturalWidth)) return null;
    var c = document.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight; c.width = w; c.height = h;
    var g = null; try { g = c.getContext('2d'); } catch (e) { }
    if (!g || !g.createLinearGradient) return (softImgs[key] = im);
    g.drawImage(im, 0, 0);
    var f = Math.round(Math.min(w, h) * 0.06);
    g.globalCompositeOperation = 'destination-out';
    [[0, 0, f, 0, 0, 0, f, h], [w, 0, w - f, 0, w - f, 0, f, h], [0, 0, 0, f, 0, 0, w, f], [0, h, 0, h - f, 0, h - f, w, f]].forEach(function (q) {
      var gr = g.createLinearGradient(q[0], q[1], q[2], q[3]);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(q[4], q[5], q[6], q[7]);
    });
    g.globalCompositeOperation = 'source-over';
    return (softImgs[key] = c);
  }
  // ---------- v7.8: the world map painted like the towns ----------
  // Each biome has seven seamless textures (img/world/<biome>.webp) and a sheet of props (trees, bushes, rocks, small
  // finds, landmarks). Grounds meet with soft, irregular edges: the map is drawn on a grid shifted half a tile, and
  // each layer (path, water, deep water, tall grass, rock) is cut out by one of 16 corner masks. Trees stand off the
  // grid in mixed sizes so woods look like woods. Nothing here changes where you can walk.
  var WA_VER = '84a';
  function PIC(n, sz) { return '<i class="pic" style="width:' + sz + 'px;height:' + sz + 'px;background-image:url(' + artUrl('world/i_' + n + '.webp') + '?v=' + WA_VER + ')"></i>'; }
  var WA = { tex: {}, props: {}, pad: {}, cut: {}, ncut: 0, masks: null, bw: {}, nbw: 0 };
  var WLAYER = { ground: 0, ground2: 1, path: 2, grass: 3, water: 4, deep: 5, rock: 6 };
  function waImg(key, url) {
    var o = WA[key === 'masks' ? 'm' : key];
    if (o) return o;
    var im = new Image(); im.onload = function () { im._ok = 1; WA.cut = {}; WA.ncut = 0; renderWin(true); }; var u = artUrl(url); im.src = u + (u.indexOf('data:') === 0 || u.indexOf('?') >= 0 ? '' : '?v=' + WA_VER);
    WA[key === 'masks' ? 'm' : key] = im; return im;
  }
  function waTex(b) { var k = 't_' + b; if (!WA[k]) waImg(k, 'world/' + b + '.webp'); return WA[k]; }
  function waProps(b) { var k = 'p_' + b; if (!WA[k]) waImg(k, 'world/props_' + b + '.webp'); return WA[k]; }
  function waMasks() { if (!WA.m) waImg('masks', 'world/masks.webp'); return WA.m; }
  function waReady(b) { var t = waTex(b), m = waMasks(); return t && t._ok && m && m._ok; }
  // a 320 px copy of a texture (256 + one more tile wrapped round) so any tile-sized piece can be cut without a seam
  function waPad(b, layer) {
    var k = b + layer; if (WA.pad[k]) return WA.pad[k];
    var t = waTex(b); if (!t || !t._ok) return null;
    var c = document.createElement('canvas'); c.width = 320; c.height = 320; var g = c.getContext('2d');
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) g.drawImage(t, layer * 256, 0, 256, 256, i * 256, j * 256, 256, 256);
    return (WA.pad[k] = c);
  }
  // one layer's piece of texture, cut to its corner mask, for the tile at world tile (vx, vy) on the shifted grid
  function waPiece(b, layer, cs, vx, vy, style, T) {
    var sx = ((vx * 64 + 32) % 256 + 256) % 256, sy = ((vy * 64 + 32) % 256 + 256) % 256;
    var k = b + '|' + layer + '|' + cs + '|' + sx + '|' + sy + '|' + style;
    var c = WA.cut[k]; if (c) return c;
    var pad = waPad(b, layer), m = waMasks(); if (!pad || !m || !m._ok) return null;
    if (WA.ncut > 5000) { WA.cut = {}; WA.ncut = 0; }
    c = document.createElement('canvas'); c.width = T; c.height = T; var g = c.getContext('2d');
    g.drawImage(pad, sx, sy, 64, 64, 0, 0, T, T);
    if (cs !== 15) { g.globalCompositeOperation = 'destination-in'; g.drawImage(m, cs * 64 + 0.5, (style * 16 + ((vx % 4) + 4) % 4 + 4 * (((vy % 4) + 4) % 4)) * 64 + 0.5, 63, 63, 0, 0, T, T); }  // v7.8: sample half a pixel in, so no neighbouring mask bleeds into a seam
    WA.cut[k] = c; WA.ncut++; return c;
  }
  function wClass(ch) {
    return ch === '~' ? 'water' : ch === 'W' ? 'deep' : ch === 'b' ? 'water' : ch === '=' || ch === '|' ? 'path' : ch === 'g' ? 'grass' : (ch === 'M' || ch === '^') ? 'rock' : ch === '#' ? 'wood' : 'ground';
  }
  function wHash(x, y, k) { return vHash(x * 3 + k, y * 7 - k); }
  function waGround2(tx, ty) { return vNoise(tx, ty, 7, 5) > 0.58; }
  function paintWorld(x, ox, oy, T) {
    var W = E.WORLD, cols = WIN.c, rows = WIN.r;
    // v7.8: fetch the Gate and Rift pictures up front, so a Gate never shows as a bare glow while its arch loads
    if (!WA.pre) { WA.pre = ['gate_arch', 'portal_mask', 'rift_mask', 'rift_shards'].map(function (n) { var im = new Image(); im.src = 'img/world/' + n + '.webp?v=' + WA_VER; return im; }); }
    if (WA.gen !== W.gen) { WA.gen = W.gen; WA.bw = {}; WA.nbw = 0; zoneBoxCache = null; visZ = {}; }
    function chAt(tx, ty) { var r = W.tiles[ty]; return r ? (r.charAt(tx) || 'W') : 'W'; }
    // v7.8: the look of a place comes from a gently warped position, so the border between two biomes winds instead of running straight
    function bAt(tx, ty) {
      var k = tx + ',' + ty, c = WA.bw[k]; if (c) return c;
      var wx = tx + Math.round((vNoise(tx, ty, 5, 11) - 0.5) * 7 + (vNoise(tx, ty, 2, 23) - 0.5) * 2), wy = ty + Math.round((vNoise(tx, ty, 5, 37) - 0.5) * 7 + (vNoise(tx, ty, 2, 51) - 0.5) * 2);
      wx = Math.max(0, Math.min(W.cols - 1, wx)); wy = Math.max(0, Math.min(W.rows - 1, wy));
      var z = visZone(wx, wy, chAt(wx, wy)); c = (z && z.biome) || 'meadow';
      if (WA.nbw++ > 40000) { WA.bw = {}; WA.nbw = 0; }
      return (WA.bw[k] = c);
    }
    function deepAt(tx, ty) {
      var k = 'd' + tx + ',' + ty, c = WA.bw[k]; if (c !== undefined) return c;
      var n = 0; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) if (chAt(tx + dx, ty + dy) === 'W') n++;
      c = n >= 25 || n + (vNoise(tx, ty, 4, 77) - 0.5) * 9 + (vNoise(tx, ty, 2, 91) - 0.5) * 4 >= 22;
      return (WA.bw[k] = c);
    }
    // which layers each corner belongs to
    function has(cl, layer, tx, ty) {
      if (layer === 'water') return cl === 'water' || cl === 'deep';
      // v7.8.2: deep water sits well inside a lake with a winding outline, never as a block that follows the tiles
      if (layer === 'deep') return cl === 'deep' && deepAt(tx, ty);
      if (layer === 'ground2') return cl === 'wood' || ((cl === 'ground') && waGround2(tx, ty));
      return cl === layer;
    }
    var order = ['ground2', 'path', 'water', 'deep', 'grass', 'rock'];
    for (var vy = oy - 1; vy < oy + rows; vy++) {
      for (var vx = ox - 1; vx < ox + cols; vx++) {
        var px = (vx - ox) * T + T / 2, py = (vy - oy) * T + T / 2;
        var cx = [vx, vx + 1, vx, vx + 1], cy = [vy, vy, vy + 1, vy + 1], cl = [], bb = [];
        for (var i = 0; i < 4; i++) { cl[i] = wClass(chAt(cx[i], cy[i])); bb[i] = bAt(cx[i], cy[i]); }
        var b0 = bb[0];
        if (!waReady(b0)) continue;
        var p0 = waPiece(b0, 0, 15, vx, vy, 0, T); if (p0) x.drawImage(p0, px, py);
        // a neighbouring biome's ground blends in with a soft edge
        for (var j = 1; j < 4; j++) {
          var bj = bb[j]; if (bj === b0 || bb.indexOf(bj) < j || !waReady(bj)) continue;
          var cs0 = 0; for (var q = 0; q < 4; q++) if (bb[q] === bj) cs0 |= 1 << q;
          var pp = waPiece(bj, 0, cs0, vx, vy, 2, T); if (pp) x.drawImage(pp, px, py);
        }
        for (var L = 0; L < order.length; L++) {
          var lay = order[L], cs = 0, cnt = {}, bm = null;
          for (var q2 = 0; q2 < 4; q2++) if (has(cl[q2], lay, cx[q2], cy[q2])) { cs |= 1 << q2; cnt[bb[q2]] = (cnt[bb[q2]] || 0) + 1; }
          if (!cs) continue;
          // the layer is painted in the look of most of its corners, then any other biome's corners blend in over it
          for (var kb in cnt) if (!bm || cnt[kb] > cnt[bm]) bm = kb;
          if (!waReady(bm)) bm = b0;
          var st = lay === 'rock' ? 1 : lay === 'deep' ? 2 : 0;  // v7.8.2: deep water fades softly into the shallows (no square corners)
          // v7.8: tall grass gets a wide, thin rim of shorter blades first, so it fades into the short grass
          if (lay === 'grass' && cs !== 15) { var rim = waPiece(bm, WLAYER[lay], cs, vx, vy, 2, T); if (rim) { x.globalAlpha = 0.7; x.drawImage(rim, px, py); x.globalAlpha = 1; } }
          var pc = waPiece(bm, WLAYER[lay], cs, vx, vy, st, T); if (pc) x.drawImage(pc, px, py);
          for (var kb2 in cnt) {
            if (kb2 === bm || !waReady(kb2)) continue;
            var cs2 = 0; for (var q3 = 0; q3 < 4; q3++) if ((cs >> q3 & 1) && bb[q3] === kb2) cs2 |= 1 << q3;
            var pc2 = waPiece(kb2, WLAYER[lay], cs2, vx, vy, 2, T); if (pc2) x.drawImage(pc2, px, py);
          }
        }
      }
    }
    // cliff faces: a shadowed lip where rock meets lower ground to the south
    // v7.8.1: soft, overlapping shadows (no hard-edged strips), and cracks, ledges and loose stones across wide rock
    for (var yy = -1; yy <= rows; yy++) for (var xx = -1; xx <= cols; xx++) {
      var tx = ox + xx, ty = oy + yy, c0 = chAt(tx, ty);
      if (c0 !== 'M') continue;
      var hc = wHash(tx, ty, 61), hd = wHash(tx, ty, 62), he = wHash(tx, ty, 63);
      if (wClass(chAt(tx, ty + 1)) !== 'rock') {
        var cxs = xx * T + T / 2 + (hc - 0.5) * T * 0.3, cys = yy * T + T * (0.86 + (hd - 0.5) * 0.12), rx = T * (0.95 + he * 0.3), ry = T * 0.36;
        var rg = x.createRadialGradient(cxs, cys, 0, cxs, cys, rx);
        rg.addColorStop(0, 'rgba(20,14,12,.30)'); rg.addColorStop(0.55, 'rgba(20,14,12,.16)'); rg.addColorStop(1, 'rgba(20,14,12,0)');
        x.save(); x.translate(cxs, cys); x.scale(1, ry / rx); x.translate(-cxs, -cys); x.fillStyle = rg; x.beginPath(); x.arc(cxs, cys, rx, 0, 7); x.fill(); x.restore();
      } else if (wClass(chAt(tx, ty - 1)) === 'rock' && wClass(chAt(tx - 1, ty)) === 'rock' && wClass(chAt(tx + 1, ty)) === 'rock') {
        var bx = xx * T, by = yy * T;
        if (hc < 0.13) { // a crack
          x.strokeStyle = 'rgba(30,22,18,.42)'; x.lineWidth = 1.4; x.beginPath();
          var px0 = bx + T * (0.2 + hd * 0.4), py0 = by + T * 0.2; x.moveTo(px0, py0);
          for (var sgm = 1; sgm <= 3; sgm++) { px0 += (wHash(tx, ty, 70 + sgm) - 0.5) * T * 0.35; py0 += T * 0.2; x.lineTo(px0, py0); }
          x.stroke();
          x.strokeStyle = 'rgba(255,240,220,.10)'; x.lineWidth = 1; x.stroke();
        } else if (hc < 0.22) { // a ledge: a lit lip over a soft shadow
          var lw = T * (0.5 + hd * 0.4), lx = bx + (T - lw) * he, ly = by + T * (0.35 + hd * 0.3);
          x.fillStyle = 'rgba(20,14,12,.20)'; x.beginPath(); x.ellipse(lx + lw / 2, ly + 4, lw / 2, 4, 0, 0, 7); x.fill();
          x.strokeStyle = 'rgba(255,236,210,.22)'; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, ly); x.quadraticCurveTo(lx + lw / 2, ly - 3, lx + lw, ly); x.stroke();
        }
      }
    }
    // gentle light and shade over large areas, so a field never looks like one repeated square
    var sh = WA.shade || (WA.shade = document.createElement('canvas')); sh.width = cols + 2; sh.height = rows + 2;
    var sg = sh.getContext('2d'); sg.clearRect(0, 0, cols + 2, rows + 2);
    for (var y2 = 0; y2 < rows + 2; y2++) for (var x2 = 0; x2 < cols + 2; x2++) {
      var n = vNoise(ox + x2, oy + y2, 9, 3) - 0.5; sg.fillStyle = n > 0 ? 'rgba(255,240,200,' + (n * 0.16).toFixed(3) + ')' : 'rgba(10,20,30,' + (-n * 0.22).toFixed(3) + ')'; sg.fillRect(x2, y2, 1, 1);
    }
    x.imageSmoothingEnabled = true; x.drawImage(sh, 0, 0, cols + 2, rows + 2, -T / 2, -T / 2, (cols + 2) * T, (rows + 2) * T);
    // props: woods, rocks and small finds, drawn back to front
    var list = [], meta = window.WORLDART || {};
    function lmAnchor(tx, ty) { return chAt(tx, ty) === '#' && chAt(tx + 1, ty) === '#' && chAt(tx, ty - 1) === '#' && chAt(tx + 1, ty - 1) === '#' && chAt(tx - 1, ty) === '#' && chAt(tx + 2, ty) === '#' && wHash(tx, ty, 41) < 0.035; }
    function inLm(tx, ty) { return lmAnchor(tx, ty) || lmAnchor(tx - 1, ty) || lmAnchor(tx, ty + 1) || lmAnchor(tx - 1, ty + 1); }
    var tw = towns7();
    for (var y3 = -1; y3 < rows + 2; y3++) for (var x3 = -1; x3 < cols + 1; x3++) {
      var tx3 = ox + x3, ty3 = oy + y3, c3 = chAt(tx3, ty3), b3 = bAt(tx3, ty3), m3 = meta[b3];
      if (!m3 || inTown(tw, tx3, ty3)) continue;
      var h1 = wHash(tx3, ty3, 1), h2 = wHash(tx3, ty3, 2), h3 = wHash(tx3, ty3, 3);
      if (c3 === '#') {
        if (lmAnchor(tx3, ty3)) { list.push([b3, h1 < 0.5 ? 'lm0' : 'lm1', tx3 + 1, ty3 + 1, 1.0, 0]); continue; }
        if (inLm(tx3, ty3)) continue;
        // v7.8: trees scatter freely inside the wood, sometimes two to a tile, so the woods never line up in rows
        var h5 = wHash(tx3, ty3, 5), h6 = wHash(tx3, ty3, 6), h7 = wHash(tx3, ty3, 7);
        list.push([b3, 'tree' + Math.floor(h1 * 7), tx3 + 0.5 + (h2 - 0.5) * 0.9, ty3 + 0.75 + (h6 - 0.5) * 0.7, 0.74 + h2 * 0.5, h3 < 0.5]);
        if (h5 < 0.34) list.push([b3, 'tree' + Math.floor(h7 * 7), tx3 + 0.15 + h6 * 0.7, ty3 + 0.35 + h5 * 1.2, 0.6 + h7 * 0.3, h6 < 0.5]);
        if (h3 > 0.72) list.push([b3, h1 < 0.5 ? 'bush' + Math.floor(h2 * 3) : 'rock' + Math.floor(h2 * 3), tx3 + 0.2 + h1 * 0.6, ty3 + 0.98, 0.9, h1 < 0.5]);
      } else if (c3 === '^') list.push([b3, 'rock2', tx3 + 0.5, ty3 + 0.9, 1.05, h1 < 0.5]);
      else if (c3 === 'M' && h1 < 0.16) {
        var mk = h2 < 0.55 ? 'rock' + Math.floor(h3 * 3) : h2 < 0.85 ? 'bush' + Math.floor(h3 * 3) : 'tree' + Math.floor(h3 * 7);
        if (m3[mk]) list.push([b3, mk, tx3 + 0.25 + h3 * 0.5, ty3 + 0.7 + h1, mk.charAt(0) === 't' ? 0.55 : 0.7, h3 < 0.5]);
      }
      else if ((c3 === '.' || c3 === 'g') && h1 < (c3 === '.' ? 0.07 : 0.025)) {
        var smalls = Object.keys(m3).filter(function (k) { return !/^tree|^lm/.test(k); });
        if (smalls.length) list.push([b3, smalls[Math.floor(h2 * smalls.length)], tx3 + 0.25 + h3 * 0.5, ty3 + 0.6 + h2 * 0.3, 0.8, h3 < 0.5]);
      }
    }
    list.sort(function (a, b) { return a[3] - b[3]; });
    var sc = T / 64;
    list.forEach(function (it) {
      var im = waProps(it[0]), f = (meta[it[0]] || {})[it[1]]; if (!im || !im._ok || !f) return;
      var w = f[2] * sc * it[4], h = f[3] * sc * it[4], dx = (it[2] - ox) * T - f[4] * sc * it[4], dy = (it[3] - oy) * T - f[5] * sc * it[4];
      if (it[5]) { x.save(); x.translate((it[2] - ox) * T, 0); x.scale(-1, 1); x.translate(-(it[2] - ox) * T, 0); }
      x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse((it[2] - ox) * T, (it[3] - oy) * T - 2, w * 0.32, w * 0.1, 0, 0, 7); x.fill();
      x.drawImage(im, f[0], f[1], f[2], f[3], dx, dy, w, h);
      if (it[5]) x.restore();
    });
    // bridges and checkpoints on top
    for (var y4 = 0; y4 < rows; y4++) for (var x4 = 0; x4 < cols; x4++) {
      var c4 = chAt(ox + x4, oy + y4);
      if (c4 === 'b') {
        var hor = wClass(chAt(ox + x4 - 1, oy + y4)) !== 'water' || wClass(chAt(ox + x4 + 1, oy + y4)) !== 'water' || chAt(ox + x4 - 1, oy + y4) === 'b' || chAt(ox + x4 + 1, oy + y4) === 'b';
        x.save(); x.translate(x4 * T + T / 2, y4 * T + T / 2); if (!hor) x.rotate(Math.PI / 2);
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-T / 2, -T * 0.3, T, T * 0.66);
        x.fillStyle = '#9a6e44'; x.fillRect(-T / 2 - 1, -T * 0.36, T + 2, T * 0.66);
        x.fillStyle = '#6a4a2e'; for (var q4 = -T / 2; q4 < T / 2; q4 += 7) x.fillRect(q4, -T * 0.36, 1.5, T * 0.66);
        x.fillRect(-T / 2 - 1, -T * 0.4, T + 2, 3); x.fillRect(-T / 2 - 1, T * 0.28, T + 2, 3);
        x.restore();
      } else if (c4 === '|') { try { x.drawImage(tileArt(bAt(ox + x4, oy + y4), '|', 0), x4 * T, y4 * T); } catch (e) { } }
    }
  }
  var _tw7 = null;
  function towns7() { return _tw7 || (_tw7 = (E.WORLD.towns || []).map(function (t) { return [t.x - 1, t.y - 1, t.x + t.w, t.y + t.h]; })); }
  function inTown(tw, x, y) { for (var i = 0; i < tw.length; i++) { var r = tw[i]; if (x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3]) return true; } return false; }
  // soft fog: drawn small, one pixel a tile, then stretched and blurred over the map
  function paintFog(x, ox, oy, T) {
    var fc = WA.fog || (WA.fog = document.createElement('canvas')); fc.width = WIN.c + 2; fc.height = WIN.r + 2;
    var g = fc.getContext('2d'); g.clearRect(0, 0, fc.width, fc.height); var any = false;
    for (var fy = -1; fy <= WIN.r; fy++) for (var fx = -1; fx <= WIN.c; fx++) if (!E.worldSeenAt(S, ox + fx, oy + fy)) { g.fillStyle = 'rgba(6,8,18,.9)'; g.fillRect(fx + 1, fy + 1, 1, 1); any = true; }
    if (!any) return;
    x.save(); x.imageSmoothingEnabled = true; try { x.filter = 'blur(' + Math.round(T * 0.45) + 'px)'; } catch (e) { }
    x.drawImage(fc, 0, 0, fc.width, fc.height, -T * 0.5, -T * 0.5, fc.width * T, fc.height * T);
    x.restore();
  }
  function renderWin(force) {
    var cv = document.getElementById('mwin'); if (!cv) return;
    var W = E.WORLD, T = W.tile, w = S.world;
    var ox = Math.max(0, Math.min(W.cols - WIN.c, w.x - (WIN.c >> 1))), oy = Math.max(0, Math.min(W.rows - WIN.r, w.y - (WIN.r >> 1)));
    if (!force && Math.abs(ox - WIN.ox) <= 4 && Math.abs(oy - WIN.oy) <= 4 && cv._ok) return;
    WIN.ox = ox; WIN.oy = oy; cv._ok = 1;
    cv.style.left = ox * T + 'px'; cv.style.top = oy * T + 'px';
    var x = null; try { x = cv.getContext('2d'); } catch (e) { }
    if (x && x.drawImage) {
      var zc = visZone(w.x, w.y, 'x'), painted = false;
      if (waReady((zc && zc.biome) || 'meadow') && window.WORLDART) { try { x.clearRect(0, 0, WIN.c * T, WIN.r * T); paintWorld(x, ox, oy, T); painted = true; } catch (e) { painted = false; } }
      if (!painted) for (var yy = 0; yy < WIN.r; yy++) {
        var ty = oy + yy, row = W.tiles[ty] || '';
        for (var xx = 0; xx < WIN.c; xx++) {
          var tx = ox + xx, ch = row.charAt(tx) || 'W', z = visZone(tx, ty, ch);
          try { x.drawImage(tileArt(z.biome || 'meadow', ch, ((tx * 7 + ty * 13) ^ (tx * ty >> 2)) & 7), xx * T, yy * T); } catch (e) { }
        }
      }
      (W.towns || []).forEach(function (t) {
        if (t.x > ox + WIN.c || t.y > oy + WIN.r || t.x + t.w < ox || t.y + t.h < oy) return;
        var im = townImg(artUrl('map/town_' + t.id + '.webp'));
        var sim = softTown(im, t.id); try { if (sim) x.drawImage(sim, (t.x - ox) * T, (t.y - oy) * T, t.w * T, t.h * T); } catch (e) { }
        var tm = window.TOWNMAPS && window.TOWNMAPS[t.id], gt = tm && tm.guild && tm.guild[guildTier()];
        if (gt) { var gi = townImg(artUrl('map/guild_' + t.id + '_t' + guildTier() + '.webp')); try { if (gi.complete && gi.naturalWidth) x.drawImage(gi, (t.x - ox + gt.px) * T, (t.y - oy + gt.py) * T, gt.pw * T, gt.ph * T); } catch (e) { } }
        var tp = townImg(artUrl('map/town_' + t.id + '_top.webp'));
        var stp = softTown(tp, t.id + '_top'); try { if (stp) x.drawImage(stp, (t.x - ox) * T, (t.y - oy) * T, t.w * T, t.h * T); } catch (e) { }
      });
      // fog over the places you have not been near yet
      if (painted) paintFog(x, ox, oy, T);
      else { x.fillStyle = 'rgba(6,8,18,.86)'; for (var fy = 0; fy < WIN.r; fy++) for (var fx = 0; fx < WIN.c; fx++) if (!E.worldSeenAt(S, ox + fx, oy + fy)) x.fillRect(fx * T, fy * T, T, T); }
    }
    marksRefresh();
  }
  // v7.8: painted Gate and Rift markers (a mossy rune arch with the Gate's colour swirling in it; a tear in the air ringed by shards)
  var PG_GATE = '<i class="pg-shadow"></i><i class="pg-glow"></i><i class="pg-portal"></i><i class="pg-arch"></i>';
  var PG_RIFT = '<i class="pg-shadow"></i><i class="pg-glow"></i><i class="pg-shards"></i><i class="pg-tear"></i><i class="pg-tearcore"></i>';
  // marks and finds near you, as small pictures over the canvas
  function marksRefresh() {
    var el = document.getElementById('mmarks'); if (!el) return;
    var W = E.WORLD, T = W.tile, w = S.world, ox = WIN.ox, oy = WIN.oy, h = '';
    function inWin(q) { return q.x >= ox && q.y >= oy && q.x < ox + WIN.c && q.y < oy + WIN.r; }
    (W.pois || []).forEach(function (q) {
      if (!inWin(q)) return;
      var seen = E.worldSeenAt(S, q.x, q.y), dist = Math.abs(q.x - w.x) + Math.abs(q.y - w.y), near = dist <= 1, got = w.found[q.id];
      if (q.kind === 'chest') { got = E.chestOpenToday(S, q.id) || (q.fixed && w.found[q.id]); var sensed = w.sensed && w.sensed[q.id] === E.dayKey(); if (!(got || near || sensed || (seen && dist <= 3))) return; }
      else if (!(seen || got)) return;
      // v7.8: painted markers in the same hand as the map
      var pm = q.kind === 'chest' ? (got ? 'chest_open' : 'chest') : q.kind;
      h += '<div class="mpoi pm pm-' + q.kind + (got && q.kind !== 'nest' ? ' got' : '') + '" style="left:' + q.x * T + 'px;top:' + q.y * T + 'px;width:' + T + 'px;height:' + T + 'px"><i style="background-image:url(' + artUrl('world/m_' + pm + '.webp') + '?v=' + WA_VER + ')"></i></div>';
    });
    // v7.8.2: fishing spots, campfires, lookouts, herb patches and ore veins (shown once you have been near them)
    if (E.outsPlace) E.outsPlace().forEach(function (q) {
      if (!inWin(q) || !E.worldSeenAt(S, q.x, q.y)) return;
      var oi = E.outInfo(S, q), dn = q.kind !== 'fish' && oi.done;
      h += '<div class="mpoi pm pm-' + q.kind + (dn ? ' got' : '') + '" style="left:' + q.x * T + 'px;top:' + q.y * T + 'px;width:' + T + 'px;height:' + T + 'px"><i style="background-image:url(' + artUrl('world/m_' + q.kind + '.webp') + '?v=' + WA_VER + ')"></i></div>';
    });
    (W.marks || []).forEach(function (m) {
      if (!inWin(m) || m.hidden || !E.worldSeenAt(S, m.x, m.y)) return;
      if (m.kind === 'lair') {
        var li = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.id === m.hunt; })[0] : null;
        if (!li || !li.known || li.done) return;
        h += '<div class="mlair pm pm-lair" style="left:' + m.x * T + 'px;top:' + m.y * T + 'px;width:' + T + 'px;height:' + T + 'px;--gc:' + E.ELEMENTS[li.def.el].color + '"><i style="background-image:url(' + artUrl('world/m_lair.webp') + '?v=' + WA_VER + ')"></i></div>';
        return;
      }
      if (m.kind !== 'gate') return;
      if (E.storyGateOpen && !E.storyGateOpen(S, m.gate)) return; // v7.1: a cleared story Gate closes; it comes back as Rifts
      var gc = E.GATES[m.gate].color, cl = S.player.firstClears[E.GATES[m.gate].key || E.GATES[m.gate].rank];
      h += '<div class="m3d gate pg' + (cl ? ' cleared' : '') + (S.dungeon && S.dungeon.gi === m.gate ? ' inside' : '') + '" style="left:' + m.x * T + 'px;top:' + m.y * T + 'px;width:' + T + 'px;height:' + T + 'px;--gc:' + gc + '">' + PG_GATE + '</div>';
    });
    if (E.gatesInfo) {
      var gin = E.gatesInfo(S);
      gin.rifts.forEach(function (r) {
        if (!inWin(r) || !r.seen) return;
        var gc = r.unstable ? '#ff8a3a' : E.GATES[r.gi].color;
        h += '<div class="m3d gate pg rift' + (r.unstable ? ' unstable' : '') + (S.dungeon && S.dungeon.site === r.id ? ' inside' : '') + '" style="left:' + r.x * T + 'px;top:' + r.y * T + 'px;width:' + T + 'px;height:' + T + 'px;--gc:' + gc + '">' + PG_RIFT + '</div>';
      });
      gin.breaks.forEach(function (b) {
        b.spots.forEach(function (p) {
          if (!p || !inWin({ x: p[0], y: p[1] }) || !E.worldSeenAt(S, p[0], p[1])) return;
          h += '<div class="mbreak pm pm-break" style="left:' + p[0] * T + 'px;top:' + p[1] * T + 'px;width:' + T + 'px;height:' + T + 'px"><i style="background-image:url(' + artUrl('world/m_break.webp') + '?v=' + WA_VER + ')"></i></div>';
        });
      });
    }
    // v7.2: places you were sent to on an errand
    try { (E.errandList ? E.errandList(S) : []).forEach(function (x) {
      var e = x.e; if (e.k !== 'fetch' || e.got || !inWin({ x: e.tx, y: e.ty })) return;
      h += '<div class="mquest pm pm-errand" style="left:' + e.tx * T + 'px;top:' + e.ty * T + 'px;width:' + T + 'px;height:' + T + 'px"><i style="background-image:url(' + artUrl('world/m_errand.webp') + '?v=' + WA_VER + ')"></i></div>';
    }); } catch (e) { }
    el.innerHTML = h;
  }
  // v7.8: element icons in place of the words, so the line never runs out of room
  function zoneLine(z) { return z.id ? 'LV ' + E.showLv(z.lvl[0]) + '\u2013' + E.showLv(z.lvl[1]) + ' <span class="zl-els">' + z.els.map(function (e) { return '<i title="' + E.ELEMENTS[e].name + '">' + E.ELEMENTS[e].icon + '</i>'; }).join('') + '</span>' : 'SAFE \u00B7 NO WILD FIGHTS'; }
  function wildWhere(a) {
    var hb = E.spiritHabitat && E.spiritHabitat(a.id), regs = hb && hb.regions ? hb.regions : [];
    return regs.length ? regs.slice(0, 3).map(function (r) { return r.name; }).join(', ') : 'out on the world map';
  }
  var mapWalk = { timer: null, tiredAt: -99 };
  function mapView() {
    if (S.tw && window.TOWNMAPS && twMap()) return townView();
    var w = E.worldEnsure(S), reg = E.worldRegion(w.y, w.x), p = S.player, W = E.WORLD, T = W.tile, disc = E.worldDiscovered(S);
    var mk = heroMark(), danger = reg.id > 0 && E._i.plv(S) < reg.lvl[0];
    // v7.7.1: one slim bar over the map (area, level range, caught counter, seals, World map, Travel), so the whole
    // map and its D-pad fit on the screen without scrolling. The old "discovered places / hidden chests" line is gone.
    var h = dunContinueCard() + '<div class="panel maphead slim"><div class="mh-row"><div class="mh-txt"><div class="eyebrow">' + zoneLine(reg) + '</div>' +
      '<div class="ct">' + esc(cap1(reg.name)) + '</div></div>' +
      '<div class="mh-side"><span class="chwrap">' + caughtHereHtml(reg, true) + '</span><span class="mh-seal" title="Binding Seals">' + PIC('seal', 16) + ' ' + (p.seals || 0) + '</span></div>' +
      '<div class="mh-btns"><button class="btn small" data-act="worldmap" title="World map">' + PIC('map', 20) + '<span>Map</span></button><button class="btn small ghost" data-act="maphome" title="Travel">' + PIC('travel', 20) + '<span>Travel</span></button></div></div>' +
      (danger ? '<div class="small red mh-warn">Above your level. Wild fights here are dangerous.</div>' : '') + '</div>';
    WIN.ox = -999;
    h += '<div class="mapview" id="mapview"><div class="mapinner" id="mapinner" style="width:' + W.cols * T + 'px;height:' + W.rows * T + 'px">' +
      '<canvas class="mwin" id="mwin" width="' + WIN.c * T + '" height="' + WIN.r * T + '" style="width:' + WIN.c * T + 'px;height:' + WIN.r * T + 'px"></canvas><div id="mmarks"></div>';
    var fb = E.outBeside ? E.outBeside(S, ui.face || 'down') : null, pole = fb && fb.out.kind === 'fish' && E.fishInfo(S).rod;
    if (fb && !E.worldMark(w.x, w.y)) ui.face = fb.dir;
    h += walkerHtml('mhero', heroWalkUrl(), w.x, w.y, ui.face || 'down', pole ? '<i class="hpole"></i>' : '', 'herow' + (pole ? ' fishing' : '')) + '</div>' +
      '<div class="dpad mdpad"><button class="btn" data-act="mv" data-arg="0,-1">\u25B2</button><button class="btn" data-act="mv" data-arg="-1,0">\u25C0</button><button class="btn" data-act="mv" data-arg="1,0">\u25B6</button><button class="btn" data-act="mv" data-arg="0,1">\u25BC</button></div>' +
      '<div class="mactwrap" id="mactwrap">' + mapActHtml() + '</div>' + qlogBtn() + '</div>';
    if (mk && mk.out) {
      var oi = E.outInfo(S, mk);
      h += '<div class="panel mapact" style="--gc:' + ({ fish: '#7fd4ff', camp: '#ff9a4a', lookout: '#ffd36a', herbs: '#5fd38a', ore: '#9fe8ff' }[mk.kind]) + '"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">' + esc((oi.region.name || '').toUpperCase()) + '</div><div class="ct">' + esc(oi.name) + '</div><div class="small muted">' + esc(oi.desc) + '</div>' +
        (mk.kind === 'fish' && E.fishInfo(S).rod ? '<div class="tiny muted">' + fishLine() + '</div>' : '') + '</div>' + (mk.kind === 'fish' && E.fishInfo(S).n ? '<button class="btn small ghost" data-act="fishlog">Fish log</button>' : '') + '</div></div>';
    } else if (mk && /chest|lore|shrine|nest/.test(mk.kind)) {
      var pi = E.poiInfo(S, mk), pn = { chest: pi.unique ? 'Hidden chest' : 'Treasure chest', lore: 'Lore stone', shrine: 'Old shrine', nest: 'Mythos nest' }[mk.kind];
      var pdesc = mk.kind === 'chest' ? (pi.done ? (mk.fixed ? 'Empty. You took what was hidden here.' : 'Empty. It refills tomorrow somewhere new.') : pi.unique ? 'Something unique is inside.' : 'Crystals and loot inside. Chests move and refill every day.') : mk.kind === 'lore' ? (pi.done ? esc(pi.text) : 'Words are carved into the stone.') :
        mk.kind === 'shrine' ? (pi.done ? 'The shrine has already blessed you.' : 'A blessing of +1 ' + pi.stat + ', once.') : (pi.done ? 'The nest is quiet until tomorrow.' : 'A rare Mythos is sleeping here. Once a day.');
      h += '<div class="panel mapact" style="--gc:#ffd36a"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">' + esc((pi.region ? pi.region.name : '').toUpperCase()) + '</div><div class="ct">' + pn + '</div><div class="small muted">' + pdesc + '</div></div>' +
        '</div></div>';
    } else if (mk && mk.kind === 'gate') {
      var g = E.GATES[mk.gate], gi = mk.gate;
      h += '<div class="panel mapact" style="--gc:' + g.color + '"><div class="row"><div><div class="eyebrow">' + (mk.rift ? (mk.rift.unstable ? 'UNSTABLE RIFT' : 'RIFT') + ' \u00B7 CLOSES IN ' + fmtLeftShort(Math.max(0, (mk.rift.unstable ? mk.rift.breakAt : mk.rift.ends) - Date.now())).toUpperCase() : 'GATE') + ' \u00B7 LV ' + g.rec + '+</div><div class="ct">' + esc(g.name) + '</div></div><span class="spacer"></span>' +
        (E.hardUnlocked(S, gi) ? '<button class="btn small hardbtn" data-act="enterhard" data-arg="' + gi + '">Hard</button>' : '') + '</div></div>';
    } else if (mk && mk.kind === 'lair') {
      var li = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.id === mk.hunt; })[0] : null;
      if (li && li.known && !li.done) h += '<div class="panel mapact" style="--gc:' + E.ELEMENTS[li.def.el].color + '"><div class="eyebrow">LEGEND\u2019S LAIR</div><div class="ct">' + esc(li.hunt.lair.charAt(0).toUpperCase() + li.hunt.lair.slice(1)) + '</div><div class="small muted">' +
        (li.step >= 4 ? 'It is here. Face it when you are ready.' : 'Signs of ' + esc(li.def.name.split(',')[0]) + ' are everywhere. Finish the earlier steps of its hunt first.') + '</div></div>';
    }
    // v7.8 QoL: the how-to line shows only while you are new (fewer than 6 Mythos); after that it's one line of what a fight costs
    var newbie = Object.keys(S.allies || {}).length < 6;
    h += '<div class="maprow"><div class="mapside"><div class="muted small">' + (newbie ? 'Tap the map to walk there. Tall grass hides most wild Mythos. Wild fights cost \u03DF ' + E.WILD_COST + '. Weaken a wild Mythos, then throw a Binding Seal.' : 'Wild fights cost \u03DF ' + E.WILD_COST + '.') + '</div>' +
      '<button class="btn small" data-act="buyseal"' + (p.crystals < E.SEAL_PRICE * 3 ? ' disabled' : '') + '>Buy 3 seals \u00B7 \u25C6 ' + E.SEAL_PRICE * 3 + '</button></div></div>';
    var fa = E.fieldAbilities(S);
    h += '<div class="panel fieldab"><div class="ptitle">Mythos Field Abilities<small>A Mythos of each element teaches one at Lv ' + E.FIELD_LVL + '.</small></div>' + fa.map(function (f) {
      var t2 = f.teacher ? E.allyDef(f.teacher) : null;
      return '<div class="row fa-row' + (f.learned ? '' : ' locked') + '">' + elBadge(f.el) + '<div style="flex:1;min-width:0"><b>' + esc(f.name) + '</b><div class="small muted">' + esc(f.desc) + (t2 ? ' \u00B7 from ' + esc(t2.name) : ' \u00B7 needs a ' + E.ELEMENTS[f.el].name + ' Mythos at Lv ' + E.FIELD_LVL) + '</div></div>' +
        (f.learned ? (f.passive ? '<span class="pill green">Always on</span>' : '<button class="btn small" data-act="field" data-arg="' + f.id + '"' + (f.left > 0 ? '' : ' disabled') + '>Use \u00B7 ' + f.left + '</button>') : '') + '</div>';
    }).join('') + '</div>';
    setTimeout(mapLayout, 0);
    return h;
  }
  // v4.1: a short banner across the top of the map when you reach a place you can enter
  var GATE_OMEN = [
    'Something stirs below the roots. The burrow breathes.',
    'Cold water and old orders. The barracks never stood down.',
    'Glass bones chime in the dark. The Abbot is listening.',
    'The forge is still hot. Something is still working it.',
    'No moon here. Only eyes, and a Countess who waits.',
    'Heat rolls out of the Gate. The throne is not empty.',
    'Bells ring underwater. The Bishop calls his choir.',
    'Thunder answers your footsteps. The Khan has seen you.',
    'A black sun burns above the sanctum. Kneel, or fight.',
    'The edge of everything. The Hollow King is waiting.'
  ];
  function mapBanner(m) {
    var vw = document.getElementById('mapview'); if (!vw || !m) return;
    var old = vw.querySelector('.mbanner'); if (old) old.parentNode.removeChild(old);
    var b = document.createElement('div'), g = m.kind === 'gate' ? E.GATES[m.gate] : null;
    b.className = 'mbanner ' + m.kind;
    if (g) b.style.setProperty('--gc', g.color);
    sfx(g ? 'gate' : 'quest');
    b.innerHTML = g ? '<div class="mb-eye">\u26A0 ' + (m.rift ? (m.rift.unstable ? 'UNSTABLE RIFT' : 'RIFT') : 'GATE') + ' DETECTED \u00B7 ' + E.tierName(g.rank).toUpperCase() + ' \u00B7 LV ' + E.showLv(g.rec) + '+</div><div class="mb-name">' + esc(g.name) + '</div><div class="mb-line">' + esc(GATE_OMEN[m.gate] || 'You can enter this Gate.') + '</div>'
      : m.kind === 'zone' ? '<div class="mb-eye">' + esc((m.region || '').toUpperCase()) + ' \u00B7 LV ' + E.showLv(m.lvl[0]) + '\u2013' + E.showLv(m.lvl[1]) + '</div><div class="mb-name">' + esc(m.name) + '</div>'
      : m.kind === 'lair' ? '<div class="mb-eye">\u2726 LEGEND\u2019S LAIR</div><div class="mb-name">' + esc(m.title || 'A lair') + '</div><div class="mb-line">The air here hums. Something old is watching.</div>'
      : '<div class="mb-eye">\u2726 SAFE HAVEN</div><div class="mb-name">' + esc(m.name || 'Town') + '</div><div class="mb-line">Lanterns, friends and a warm bed.</div>';
    vw.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 3100);
  }
  function mapLayout(smooth) {
    var vw = document.getElementById('mapview'), inner = document.getElementById('mapinner'), hero = document.getElementById('mhero');
    if (!vw || !inner) return;
    fitMapHeight(vw);
    var W = E.WORLD, T = W.tile, w = S.world, width = vw.clientWidth || 360, height = vw.clientHeight || 420;
    var sc = width / (9 * T), mw = W.cols * T * sc, mh = W.rows * T * sc;
    var tx = width / 2 - (w.x + 0.5) * T * sc, ty = height / 2 - (w.y + 0.5) * T * sc;
    tx = Math.min(0, Math.max(width - mw, tx)); ty = Math.min(0, Math.max(height - mh, ty));
    inner.style.transition = smooth ? 'transform .14s linear' : 'none';
    inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')';
    if (hero) walkerPos(hero, w.x, w.y);
    renderWin(false);
    if (!vw._bound) {
      vw._bound = true;
      vw.onclick = function (ev) {
        // v4.8: a dead zone around the move arrows, so a near miss doesn't start a long walk
        if (ev.target && ev.target.closest && ev.target.closest('.mactwrap, .qlogbtn, .partybtn')) return;
        var pad = document.querySelector('.mdpad');
        if (pad) { var pr = pad.getBoundingClientRect(), dz = 30; if (ev.clientX >= pr.left - dz && ev.clientX <= pr.right + dz && ev.clientY >= pr.top - dz && ev.clientY <= pr.bottom + dz) return; }
        var r = vw.getBoundingClientRect(), m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\) scale\(([\d.]+)\)/.exec(inner.style.transform || '');
        if (!m) return;
        var x = Math.floor((ev.clientX - r.left - +m[1]) / (+m[3] * T)), y = Math.floor((ev.clientY - r.top - +m[2]) / (+m[3] * T));
        walkTo(x, y);
      };
    }
  }
  // v7.7.1: a map fills the screen from its own top down to the tab bar, so the whole D-pad shows the moment the page
  // opens, on every phone size. Anything under the map (tips, field abilities) is still there if you scroll.
  function fitMapHeight(vw) {
    var main = document.getElementById('main');
    if (!vw || !main || !vw.getBoundingClientRect) return;
    var mr = main.getBoundingClientRect(), vr = vw.getBoundingClientRect();
    var top = vr.top - mr.top + main.scrollTop, pb = 0;
    try { pb = parseFloat(getComputedStyle(main).paddingBottom) || 0; } catch (e) { }
    var avail = Math.floor((main.clientHeight || window.innerHeight) - top - Math.min(pb, 12) - 6);
    if (avail > 0 && mr.height > 0) { vw.style.height = Math.max(240, avail) + 'px'; vw.style.minHeight = '0'; }
    if (!fitMapHeight._bound) { fitMapHeight._bound = true; window.addEventListener('resize', function () { var v = document.getElementById('mapview') || document.querySelector('.twview') ; if (v) { if (v.id === 'mapview') mapLayout(); else fitMapHeight(v); } }); }
  }
  // the whole world at a glance: places you have seen, towns you can travel to, Gates and lairs you know about
  var overviewUrl = null, overviewKey = '';
  function worldPicture(all) {
    var W = E.WORLD; E.worldEnsure(S);
    var key = (W.gen | 0) + ':' + (all ? 'all' : (S.world.fog || '').length + ':' + (S.world.fog || '').slice(-40) + ':' + (S.world.steps | 0));
    if (overviewUrl && overviewKey === key) return overviewUrl;
    var c = document.createElement('canvas'); c.width = W.cols; c.height = W.rows;
    var x = null; try { x = c.getContext('2d'); } catch (e) { }
    if (!x || !x.createImageData) return '';
    var img = x.createImageData(W.cols, W.rows), d = img.data, cache = {};
    function col(biome, ch) {
      var k = biome + ch; if (cache[k]) return cache[k];
      var P = BIOME_PAL[biome] || BIOME_PAL.meadow, src = { '.': P.g, g: P.t, '=': P.p, b: '#9a6e44', '#': P.tr, M: P.r, W: P.w, '~': P.w, '^': P.r, H: '#e8c070', '|': '#ff4040' }[ch] || P.g;
      var n = parseInt(src.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255];
      if (ch === '~') v = v.map(function (a) { return a + (255 - a) * 0.25; }); if (ch === '#') v = v.map(function (a) { return a * 0.85; });
      return (cache[k] = v);
    }
    for (var y = 0; y < W.rows; y++) {
      var row = W.tiles[y];
      for (var xx = 0; xx < W.cols; xx++) {
        var i = (y * W.cols + xx) * 4, z = E.worldRegion(y, xx), v = col(z.biome, row.charAt(xx)), seen = all || E.worldSeenAt(S, xx, y);
        d[i] = seen ? v[0] : 10; d[i + 1] = seen ? v[1] : 12; d[i + 2] = seen ? v[2] : 24; d[i + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    try { overviewUrl = c.toDataURL('image/png'); overviewKey = key; } catch (e) { overviewUrl = ''; }
    return overviewUrl;
  }
  function visitedTowns() { var w = E.worldEnsure(S); return (E.WORLD.towns || []).filter(function (t) { return t.id === 'veyl' || (w.towns || {})[t.id]; }); }
  ACTIONS.worldmap = function () {
    var W = E.WORLD, w = E.worldEnsure(S), url = worldPicture(), here = E.worldRegion(w.y, w.x);
    var svg = '<svg class="wm-svg" viewBox="0 0 ' + W.cols + ' ' + W.rows + '" preserveAspectRatio="xMidYMid meet">' + (url ? '<image href="' + url + '" x="0" y="0" width="' + W.cols + '" height="' + W.rows + '" style="image-rendering:pixelated"/>' : '');
    W.regions.forEach(function (r) {
      if (!r.id || !(w.seen || {})[r.id]) return;
      svg += '<text x="' + (r.x0 + (r.x1 - r.x0) / 2) + '" y="' + (r.y0 + 12) + '" text-anchor="middle" class="wm-reg">' + esc(r.name) + '</text>';
    });
    visitedTowns().forEach(function (t) { svg += '<rect x="' + t.x + '" y="' + t.y + '" width="' + t.w + '" height="' + t.h + '" fill="#ffd36a" fill-opacity=".85" stroke="#1a1208" stroke-width="1.5"/><text x="' + (t.x + t.w / 2) + '" y="' + (t.y - 3) + '" text-anchor="middle" class="wm-town">' + esc(t.name) + '</text>'; });
    (W.marks || []).forEach(function (m) {
      if (m.hidden || !E.worldSeenAt(S, m.x, m.y)) return;
      if (m.kind === 'gate') svg += '<circle cx="' + (m.x + 0.5) + '" cy="' + (m.y + 0.5) + '" r="4" fill="' + E.GATES[m.gate].color + '" stroke="#fff" stroke-width="1"/>';
      if (m.kind === 'lair') { var li = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.id === m.hunt; })[0] : null; if (li && li.known && !li.done) svg += '<path d="M' + (m.x - 5) + ' ' + (m.y + 4) + 'l2-8 3 5 3-6 3 6 3-5 2 8z" fill="#ffd36a" stroke="#1a1208" stroke-width="1"/>'; }
    });
    svg += '<circle cx="' + (w.x + 0.5) + '" cy="' + (w.y + 0.5) + '" r="6" fill="#ff5a8a" stroke="#fff" stroke-width="2"/></svg>';
    var o = openModal('<div class="panel"><div class="ptitle">World Map<small>You are in ' + esc(here.name) + (here.region && here.region !== here.name ? ', ' + esc(here.region) : '') + '</small></div><div class="wm-box">' + svg + '</div>' +
      '<div class="small muted" style="margin-top:6px">Pinch or use + and − to zoom, drag to move. Gold: towns you have visited. Dots: Gates you have seen. Crowns: lairs of legends you are hunting.</div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn" data-x="travel">Travel</button><button class="btn ghost" data-x="close">Close</button></div></div>', { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); };
    o.querySelector('[data-x=travel]').onclick = function () { closeModal(o); ACTIONS.maphome(); };
    wmZoom(o.querySelector('.wm-box'), o.querySelector('.wm-svg'), W.cols, W.rows, w.x + 0.5, w.y + 0.5);
  };
  // v7.4.3: pinch to zoom (fingers apart = in, together = out), drag to move, mouse wheel, +/- buttons and a reset on the World Map
  function wmZoom(box, svg, MW, MH, px, py) {
    if (!box || !svg) return;
    var vb = { x: 0, y: 0, w: MW, h: MH }, MIN = Math.max(24, MW / 12), pts = {}, start = null, moved = false;
    function clamp() {
      vb.w = Math.max(MIN, Math.min(MW, vb.w)); vb.h = vb.w * MH / MW;
      vb.x = Math.max(0, Math.min(MW - vb.w, vb.x)); vb.y = Math.max(0, Math.min(MH - vb.h, vb.y));
      svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h);
      if (zl) zl.textContent = Math.round(MW / vb.w * 10) / 10 + 'x';
    }
    function toMap(cx, cy) { var r = svg.getBoundingClientRect(); return { x: vb.x + (cx - r.left) / (r.width || 1) * vb.w, y: vb.y + (cy - r.top) / (r.height || 1) * vb.h }; }
    function zoomAt(k, cx, cy) { var m = toMap(cx, cy), nw = Math.max(MIN, Math.min(MW, vb.w / k)), f = nw / vb.w; vb.x = m.x - (m.x - vb.x) * f; vb.y = m.y - (m.y - vb.y) * f; vb.w = nw; clamp(); }
    var bar = document.createElement('div'); bar.className = 'wm-zoom';
    bar.innerHTML = '<button class="btn small ghost" data-z="in" aria-label="Zoom in">+</button><span class="wm-zl">1x</span><button class="btn small ghost" data-z="out" aria-label="Zoom out">\u2212</button><button class="btn small ghost" data-z="me">Me</button><button class="btn small ghost" data-z="all">All</button>';
    box.style.position = 'relative'; if (box.parentNode) box.parentNode.insertBefore(bar, box.nextSibling); else box.appendChild(bar); // v7.8.1: under the map, so it covers nothing
    var zl = bar.querySelector('.wm-zl');
    function mid() { var r = svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    bar.querySelector('[data-z=in]').onclick = function () { var c = mid(); zoomAt(1.6, c[0], c[1]); };
    bar.querySelector('[data-z=out]').onclick = function () { var c = mid(); zoomAt(1 / 1.6, c[0], c[1]); };
    bar.querySelector('[data-z=all]').onclick = function () { vb = { x: 0, y: 0, w: MW, h: MH }; clamp(); };
    bar.querySelector('[data-z=me]').onclick = function () { vb.w = MW / 4; vb.h = vb.w * MH / MW; vb.x = px - vb.w / 2; vb.y = py - vb.h / 2; clamp(); };
    svg.style.touchAction = 'none'; box.style.touchAction = 'none';
    function spread() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    function center() { var k = Object.keys(pts), sx = 0, sy = 0; k.forEach(function (i) { sx += pts[i].x; sy += pts[i].y; }); return { x: sx / k.length, y: sy / k.length }; }
    svg.addEventListener('pointerdown', function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { svg.setPointerCapture(e.pointerId); } catch (x) { } start = { d: spread(), c: center(), vb: { x: vb.x, y: vb.y, w: vb.w, h: vb.h } }; moved = false; e.preventDefault(); });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !start) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var r = svg.getBoundingClientRect(), c = center(), sc = start.vb.w / (r.width || 1);
      if (Object.keys(pts).length >= 2 && start.d > 0) {
        var k = spread() / start.d, nw = Math.max(MIN, Math.min(MW, start.vb.w / k)), f = nw / start.vb.w;
        var m = { x: start.vb.x + (start.c.x - r.left) * sc, y: start.vb.y + (start.c.y - r.top) * sc };
        vb.w = nw; vb.x = m.x - (start.c.x - r.left) * sc * f - (c.x - start.c.x) * sc * f; vb.y = m.y - (start.c.y - r.top) * sc * f - (c.y - start.c.y) * sc * f;
      } else { vb.x = start.vb.x - (c.x - start.c.x) * sc; vb.y = start.vb.y - (c.y - start.c.y) * sc; }
      moved = true; clamp(); e.preventDefault();
    });
    function up(e) { delete pts[e.pointerId]; start = Object.keys(pts).length ? { d: spread(), c: center(), vb: { x: vb.x, y: vb.y, w: vb.w, h: vb.h } } : null; }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    svg.addEventListener('dblclick', function (e) { zoomAt(2, e.clientX, e.clientY); });
    clamp();
  }
  // free travel between towns you have visited; with Skyrider you can also fly to any Gate you have found
  ACTIONS.maphome = function () {
    if (S.dungeon) return toast('Finish or leave the Gate you are in first.');
    var towns = visitedTowns(), sky = E.fieldAbilities(S).filter(function (f) { return f.id === 'skyride' && f.learned; })[0];
    var gates = sky ? (E.WORLD.marks || []).filter(function (m) { return m.kind === 'gate' && !m.hidden && E.worldSeenAt(S, m.x, m.y) && (!E.storyGateOpen || E.storyGateOpen(S, m.gate)); }).map(function (m) { return { gate: m.gate, x: m.x, y: m.y }; }) : [];
    if (sky && E.gatesInfo) E.gatesInfo(S).rifts.forEach(function (r) { if (r.seen) gates.push({ gate: r.gi, x: r.x, y: r.y, rift: r }); });
    var o = openModal('<div class="panel"><div class="ptitle">Travel<small>Towns you have been to are always a free trip</small></div>' + towns.map(function (t) {
      var rd = E.worldRegionDef(t.region);
      return '<button class="btn block" data-town="' + t.id + '" style="margin-top:6px">' + esc(t.name) + ' <span class="muted small">' + esc(rd ? rd.name : '') + '</span></button>';
    }).join('') + (sky ? '<div class="eyebrow" style="margin-top:10px">SKYRIDER \u00B7 ' + sky.left + ' LEFT TODAY</div>' + (gates.length ? gates.map(function (m) {
      return '<button class="btn block ghost" data-fly="' + m.x + ',' + m.y + '" style="margin-top:6px"' + (sky.left > 0 ? '' : ' disabled') + '>' + esc(E.GATES[m.gate].name) + (m.rift ? ' <span class="muted small">' + (m.rift.unstable ? 'unstable Rift' : 'Rift') + ' \u00B7 ' + esc(m.rift.region) + '</span>' : '') + '</button>'; }).join('') : '<div class="small muted">No Gates found yet.</div>') : '') +
      '<div class="btns" style="margin-top:10px"><button class="btn ghost" data-x="close">Close</button></div></div>', { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); };
    o.querySelectorAll('[data-town]').forEach(function (bt) { bt.onclick = function () { closeModal(o); sfx('travel'); enterTown(bt.getAttribute('data-town')); toast('You travel to ' + E.worldTownById(bt.getAttribute('data-town')).name + '.'); }; });
    o.querySelectorAll('[data-fly]').forEach(function (bt) { bt.onclick = function () {
      var r = E.useField(S, 'skyride', bt.getAttribute('data-fly')); if (r.error) { toast(r.error); return; }
      E.worldReveal(S, 3); save(); closeModal(o); render(); sfx('travel'); toast('Skyrider carries you there.');
    }; });
  };
  // walk into a town (from its gate on the map, or by travelling there)
  function enterTown(tid, local) {
    var t = E.worldTownById(tid), m = window.TOWNMAPS && twResolve(tid); if (!t || !m) return;
    stopWalk();
    var w = E.worldEnsure(S); w.towns = w.towns || {}; w.towns[tid] = 1; w.lastTown = tid;
    var x = m.start[0], y = m.start[1];
    if (local) { var e = (m.exits || []).filter(function (q) { return q[0] === local.x && q[1] === local.y; })[0]; if (e) { x = e[0] + (e[0] === 0 ? 1 : e[0] === m.cols - 1 ? -1 : 0); y = e[1] + (e[1] === 0 ? 1 : e[1] === m.rows - 1 ? -1 : 0); } }
    var d = E.worldTownDoor(t); w.x = d.x; w.y = d.y;
    var gtn = guildTier(), seenT = S.player.gtSeen | 0;
    if (S.guild && gtn > seenT && m.guild) { setTimeout(function () { sysMsg('Lantern Guild', 'THE HALL HAS GROWN', 'Word of your rank has spread. The Lantern Hall has been rebuilt as the <b>' + esc(m.guild[gtn].name) + '</b>. Go and take a look.'); }, 400); S.player.gtSeen = gtn; }
    S.tw = { map: tid, x: x, y: y, dir: local ? (y > m.rows / 2 ? 'up' : 'down') : 'down' };
    ui.tab = 'hunt'; ui.hview = 'map'; save(); render();
    var mn = $('#main'); if (mn) mn.scrollTop = 0;
    if (!S.player.twSeen) { S.player.twSeen = 1; save(); sysMsg('[ ' + esc(m.name) + ' ]', 'WELCOME TO TOWN', 'Walk with the arrows or tap where you want to go. Walk up to people to talk, and walk into a door to go inside. Walk out through a gate in the town wall to go back out into the world.'); }
  }
  function stopWalk() { clearTimeout(mapWalk.timer); mapWalk.timer = null; }
  function walkTo(x, y) {
    stopWalk();
    var path = E.worldPath(S, x, y);
    if (!path) { toast('You can\'t walk there.'); return; }
    var i = 0;
    (function next() {
      if (i >= path.length || ui.tab !== 'hunt' || ui.battle) { mapWalk.timer = null; return; }
      var stop = mapStep(path[i][0], path[i][1], i < path.length - 1); i++;
      if (!stop) mapWalk.timer = setTimeout(next, 150);
    })();
  }
  /** Moves one tile. Returns true when walking should stop (a fight, a new region, a landmark). */
  // v5.2: the interact button sits on the map and only shows when you stand on something you can use
  // v5.4.3: quest log on the map: errands, townsfolk side quests, story, bounties and guild orders.
  // Your own real-life quests are never listed here.
  function qlogCount() {
    var n = 0;
    try { if (E.errandList) n += E.errandList(S).length; } catch (e) { }
    try { (E.NPCS || []).forEach(function (x) { var q = E.npcQuest(S, x.id); if (q && q.q && q.st && q.st.on) n++; }); } catch (e) { }
    try { if (E.smithActive) n += E.smithActive(S).length; } catch (e) { }
    return n;
  }
  function qlogReady() {
    var n = 0;
    try { if (E.errandList) E.errandList(S).forEach(function (x) { if (x.ready) n++; }); } catch (e) { }
    try { (E.NPCS || []).forEach(function (x) { var q = E.npcQuest(S, x.id); if (q && q.ready) n++; }); } catch (e) { }
    try { if (E.legendReady) n += E.legendReady(S); } catch (e) { }
    try { if (E.smithActive) E.smithActive(S).forEach(function (x) { if (x.info.ready) n++; }); } catch (e) { }
    try { E.bountyEnsure(S); [0, 1].forEach(function (sl) { E.bounties(S, sl).forEach(function (b) { if (b && b.done && !b.claimed) n++; }); }); } catch (e) { }
    return n;
  }
  function qlogBtn() {
    var n = qlogCount(), r = qlogReady();
    return '<button class="btn small partybtn" data-act="partyview">' + PIC('party', 20) + ' Party</button>' +
      '<button class="btn small qlogbtn' + (r ? ' hasready' : '') + '" data-act="qlog">' + PIC('qlog', 20) + ' Quest log' + (n ? ' <b class="qlogn">' + n + '</b>' : '') + (r ? ' <b class="qlogr">\u2713 ' + r + '</b>' : '') + '</button>';
  }
  // v5.4.4: every job says plainly what to do, with a count where there is one
  function qGoal(t, n, gate) {
    var pl = function (w, ws) { return n === 1 ? w : (ws || w + 's'); };
    var G = {
      kills: 'Defeat ' + n + ' ' + pl('creature'), wins: 'Win ' + n + ' ' + pl('battle'), clears: 'Clear ' + n + ' ' + pl('Gate'), contracts: 'Finish ' + n + ' ' + pl('contract'),
      quests: 'Finish ' + n + ' of your own daily ' + pl('quest'), trialWins: 'Win ' + n + ' Mythos ' + pl('Trial'), legendSteps: 'Finish ' + n + ' Legend Hunt ' + pl('step'), catches: 'Catch ' + n + ' wild ' + pl('Mythos', 'Mythos'),
      chests: 'Open ' + n + ' ' + pl('chest') + ' on the map', bonds: 'Bond with your Mythos ' + n + ' ' + pl('time'), level: 'Reach hunter level ' + n,
      spirits: 'Have ' + n + ' Mythos in your collection', streak: 'Reach a ' + n + '-day streak', bosses: 'Defeat ' + n + ' ' + pl('boss', 'bosses'),
      rifts: 'Clear ' + n + ' Rift ' + pl('Gate'), seals: 'Throw ' + n + ' Binding ' + pl('Seal'), elites: 'Defeat ' + n + ' elite ' + pl('enemy', 'enemies')
    };
    if (t === 'gate') { var g = E.GATES && E.GATES[gate]; return 'Clear ' + (g ? g.name : 'the Gate'); }
    return G[t] || ('Reach ' + n + ' ' + String(t).replace(/([A-Z])/g, ' $1').toLowerCase());
  }
  function qrow(title, sub, have, need, done, tag, todo, btn) {
    var pct = need ? Math.round(Math.min(1, have / need) * 100) : (done ? 100 : 0);
    return '<div class="qlog-row' + (done ? ' done' : '') + '"><div class="qlog-t">' + (tag ? '<span class="qlog-tag">' + esc(tag) + '</span> ' : '') + esc(title) + '</div>' +
      (todo ? '<div class="qlog-do">\u25B8 ' + esc(todo) + (need ? ' <b>(' + Math.min(have, need) + '/' + need + ')</b>' : '') + '</div>' : '') +
      (sub ? '<div class="tiny muted">' + esc(sub) + '</div>' : '') +
      (need ? '<div class="qlog-bar"><i style="width:' + pct + '%"></i></div>' + (done && !btn ? '<div class="tiny green">Ready to hand in</div>' : '') : (done && !btn ? '<div class="tiny green">Done</div>' : '')) +
      (btn ? '<div class="qlog-act">' + btn + '</div>' : '') + '</div>';
  }
  ACTIONS.golegends = function () { while (modalStack.length) closeModal(); if (S.tw && ACTIONS.twleave) ACTIONS.twleave(); ui.tab = 'hunt'; ui.hview = 'legends'; render(); $('#main').scrollTop = 0; };
  ACTIONS.qlog = function () {
    var h = '<div class="panel qlog"><div class="ptitle">Quest log<small>Side quests and in-game jobs</small></div>', any = false;
    // errands from townsfolk
    var er = []; try { er = E.errandList ? E.errandList(S) : []; } catch (e) { }
    if (er.length) {
      any = true; h += '<div class="eyebrow">ERRANDS</div>';
      er.forEach(function (x) {
        var who = E.townPerson ? E.townPerson(x.e.town, x.e.id) : null, town = E.TOWNS && E.TOWNS[x.e.town];
        var n = x.e.need, tn = town ? town.name : 'town', todo = {
          wins: 'Win ' + n + ' ' + (n === 1 ? 'battle' : 'battles'), kills: 'Defeat ' + n + ' ' + (n === 1 ? 'creature' : 'creatures'), catch: 'Catch ' + n + ' wild Mythos',
          quests: 'Finish ' + n + ' of your own daily ' + (n === 1 ? 'quest' : 'quests'), bond: 'Bond with your Mythos ' + n + ' ' + (n === 1 ? 'time' : 'times'),
          chest: 'Open ' + n + ' treasure ' + (n === 1 ? 'chest' : 'chests') + ' on the map', deliver: 'Bring the ' + (x.e.item || 'parcel') + ' to ' + (x.e.targetName || 'them') + ' in ' + tn,
          travel: 'Bring ' + (x.e.item || 'the parcel') + ' to ' + (x.e.targetName || 'them') + ' in ' + ((E.TOWNS[x.e.ttown] || {}).name || 'another town'),
          fetch: 'Go to ' + (x.e.place || 'the place') + ' ' + (x.e.where || '') + (x.e.region ? ' (' + x.e.region + ')' : '') + ' and pick up ' + (x.e.item || 'what they need') + '. It is marked on your map' }[x.e.k] || 'Do what they asked';
        if (x.e.k === 'travel' && !x.ready && E.townWhere) { var tw0 = E.townWhere(S, x.e.ttown, x.e.target); if (tw0 && tw0.town !== x.e.ttown) todo += '. Today they are in ' + ((E.TOWNS[tw0.town] || {}).name || 'another town'); }
        if (x.ready) todo = (x.e.k === 'deliver' || x.e.k === 'travel' ? 'Delivered: talk to ' : x.e.k === 'fetch' ? 'Found it: bring it back to ' : 'Done: go back to ') + (who ? who.name : 'them') + ' in ' + tn + ' for your reward';
        h += qrow('Errand for ' + (who ? who.name : 'a townsperson'), '\u201C' + x.e.text + '\u201D \u00B7 Reward \u25C6 ' + x.e.cr + ', ' + x.e.xp + ' XP', x.prog, x.e.need, x.ready, 'Errand', todo, x.ready ? '<button class="btn small gold" data-act="qturn" data-arg="' + 'e:' + x.e.town + '/' + x.e.id + '">Turn in</button>' : '');
      });
    }
    // v7.8.2: fishing: the pole quest, then the next rod
    try {
      var fi = E.fishInfo ? E.fishInfo(S) : null, pa = fi && fi.pole ? E.anglerInfo(S, 'veyl', 'netta') : null;
      if (pa && pa.state === 'active') {
        any = true; h += '<div class="eyebrow">FISHING</div>';
        h += qrow('Make your own pole', 'For Netta Brine, Veyl Harbor', (pa.willow ? 1 : 0) + pa.wins, 4, pa.ready, 'Fishing', pa.ready ? 'Done: go back to Netta in Veyl Harbor' : (pa.willow ? '' : 'Cut a willow switch at the herb patch in Burrow Meadows (' + herbWhere() + '). ') + (pa.wins >= 3 ? '' : 'Win ' + (3 - pa.wins) + ' more wild ' + (3 - pa.wins === 1 ? 'fight' : 'fights') + ' for hook bone.'));
      }
    } catch (e) { }
    // v7.8.3: smiths' requests
    try {
      var sa = E.smithActive ? E.smithActive(S) : [];
      if (sa.length) { any = true; h += '<div class="eyebrow">SMITHS</div>'; sa.forEach(function (x) {
        var q = x.info, tn = (E.TOWNS[x.town] || {}).name || 'town';
        h += qrow('Request for ' + x.smith, 'Reward: ' + q.reward + (q.fee ? ' (forging fee \u25C6 ' + q.fee + ')' : ''), q.have, q.need, q.ready, 'Smith',
          q.ready ? 'Done: bring them to ' + x.smith.split(' ')[0] + ' in ' + tn : 'Bring ' + q.need + ' ' + q.parts + ' from ' + q.mythos + ' in ' + q.place, '');
      }); }
    } catch (e) { }
    // townsfolk side quests (Veyl Haven)
    var sq = [];
    (E.NPCS || []).forEach(function (n) { try { var q = E.npcQuest(S, n.id); if (q && q.q && q.st && q.st.on) sq.push(q); } catch (e) { } });
    if (sq.length) {
      any = true; h += '<div class="eyebrow">SIDE QUESTS</div>';
      sq.forEach(function (q) {
        var g = q.q.goal || {}, todo = q.ready ? 'Done: go back to ' + (q.npc ? q.npc.name : 'them') + ' in Veyl Harbor for your reward' : qGoal(g.t, g.n, g.n);
        h += qrow(q.q.title || q.q.name || 'Quest', 'From ' + (q.npc ? q.npc.name : 'a townsperson') + (q.daily ? ' \u00B7 daily quest' : ''), q.have, q.need, q.ready, 'Side', todo, q.ready ? '<button class="btn small gold" data-act="qturn" data-arg="' + 'n:' + q.npc.id + '">Turn in</button>' : '');
      });
    }
    // v5.9 legend hunts that have started
    try {
      var lh = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.known && !x.done; }) : [];
      if (lh.length) { any = true; h += '<div class="eyebrow">LEGEND HUNTS</div>'; lh.forEach(function (x) {
        var cur = x.steps[Math.min(4, x.step)], rd = x.canOffer || x.canFight;
        h += qrow(x.def.name.split(',')[0], 'Step ' + (x.step + 1) + ' of 5 \u00B7 ' + cur.name, 0, 0, rd, 'Legend', cur.text, '<button class="btn small' + (rd ? ' gold' : '') + '" data-act="golegends">Open</button>');
      }); }
    } catch (e) { }
    // story: the next chapter that is open and unread, or the next one to unlock
    try {
      var next = null, lockd = null;
      (E.STORY || []).forEach(function (ch) { if (next) return; var open = E.reqMet(S, ch.req), read = S.story && S.story.read && S.story.read[ch.id]; if (open && !read) next = ch; else if (!open && !lockd) lockd = ch; });
      if (next || lockd) { any = true; h += '<div class="eyebrow">STORY</div>' + (next ? qrow(next.title, 'A new chapter is ready.', 0, 0, true, 'Story', 'Read it in Journey > Story', '<button class="btn small gold" data-act="qturn" data-arg="' + 's:' + next.id + '">Read</button>') : qrow(lockd.title, 'The next chapter of the story.', 0, 0, false, 'Story', 'To unlock: ' + (E.reqText ? E.reqText(lockd.req) : 'grow stronger'))); }
    } catch (e) { }
    // bounties
    try {
      E.bountyEnsure(S); var bl = [];
      [0, 1].forEach(function (slot) { E.bounties(S, slot).forEach(function (b) { if (b && !b.claimed) bl.push([slot, b]); }); });
      if (bl.length) { any = true; h += '<div class="eyebrow">BOUNTIES</div>'; bl.forEach(function (x) { h += qrow(x[0] ? 'Weekly bounty' : 'Daily bounty', x[1].done ? 'Claim the reward in Journey > Rewards.' : 'Resets ' + (x[0] ? 'each week' : 'each day') + '.', x[1].have, x[1].need, x[1].done, x[0] ? 'Weekly' : 'Daily', x[1].done ? 'Done: ' + x[1].text : x[1].text, x[1].done ? '<button class="btn small gold" data-act="qturn" data-arg="' + 'b:' + x[0] + ':' + x[1].i + '">Claim</button>' : ''); }); }
    } catch (e) { }
    // guild board
    try {
      var gi = E.guildInfo ? E.guildInfo(S) : null;
      if (gi && gi.joined && gi.board && gi.board.length) { any = true; h += '<div class="eyebrow">GUILD BOARD</div>'; gi.board.forEach(function (o) {
        var todo = o.done ? 'Done for today' : o.kind === 'hunt' ? 'Hunt down the ' + o.foe + ' from the guild board (' + o.energy + ' energy)' : o.kind === 'donate' ? 'Pay \u25C6 ' + o.cost + ' crystals at the guild board' : 'Hand over ' + o.cost + ' Forge Shards at the guild board';
        h += qrow(o.title, o.text + ' \u00B7 +' + o.merit + ' merit', 0, 0, o.done, 'Guild', todo, o.done ? '' : '<button class="btn small " data-act="qturn" data-arg="' + 'g:' + o.i + '">' + (o.kind === 'hunt' ? 'Hunt' : 'Hand over') + '</button>'); }); }
    } catch (e) { }
    if (!any) h += '<div class="muted small">No jobs right now. Talk to townsfolk to pick up errands.</div>';
    h += '<div class="btns" style="margin-top:10px"><button class="btn block" data-x="close">Close</button></div></div>';
    var o = openModal(h); if (o) { bind(o); ui.qlogModal = o; var c = o.querySelector('[data-x=close]'); if (c) c.onclick = function () { closeModal(o); }; }
  };
  // v5.4.5: party screen from the map. It opens over the map, so Back puts you right where you were.
  ACTIONS.partyview = function (sel) {
    twStop && twStop();
    var P = E.ensureParty(S), ids = (P.ids || []).filter(function (id) { return S.allies[id]; }).slice(0, E.partySlots(S));
    var slots = E.partySlots(S);
    var cur = sel && ids.indexOf(sel) >= 0 ? sel : ids[0];
    function stat(lbl, v, max, col) { return '<div class="pv-stat"><span>' + lbl + '</span><b>' + v + '</b>' + (max ? '<i><u style="width:' + Math.min(100, v / max * 100).toFixed(0) + '%;background:' + col + '"></u></i>' : '') + '</div>'; }
    function detail(id) {
      var a = E.allyDef(id), own = E.ensureAlly(S.allies[id]), F = E.allyFormA(id, own), u = E._i.allyUnit(S, id), need = E.allyXpNeeded(own.lvl), maxed = own.lvl >= E.MAX_ALLY_LVL;
      var mx = { hp: 0, atk: 0, def: 0 }; ids.forEach(function (k) { var v = E._i.allyUnit(S, k); mx.hp = Math.max(mx.hp, v.maxHp); mx.atk = Math.max(mx.atk, v.atk); mx.def = Math.max(mx.def, v.def); });
      var abl = E.spiritAbilities(id, own.lvl), fld = E.FIELD[a.el], el = E.ELEMENTS[a.el] || {};
      var h = '<div class="pv-top" style="--gc:' + a.color + '"><div class="pv-art">' + auraArt(id, F, 150) + '</div><div class="pv-id"><div class="ct">' + esc(own.nick || F.name) + '</div>' +
        '<div class="small">' + elBadge(a.el) + ' ' + esc(el.name || '') + ' · ' + esc(a.role || '') + ' · ' + rarChip(a.rarity) + '</div>' +
        '<div class="small muted">' + (own.nick ? esc(F.name) + ' · ' : '') + 'Form ' + (F.idx + 1) + (u.tier ? ' · Tier ' + '★'.repeat(u.tier) : '') + (S.starter === id ? ' · ★ first partner' : '') + '</div>' +
        '<div class="sl">Lv ' + own.lvl + '/' + E.MAX_ALLY_LVL + (maxed ? ' · MAX' : ' · ' + own.xp + '/' + need + ' XP') + '</div><div class="bar sp"><i style="width:' + (maxed ? 100 : own.xp / need * 100) + '%"></i></div>' +
        '<div class="sl pink">♥ Bond ' + (own.bond || 0) + '/' + E.MAX_BOND + (bondTasteLine(id) ? ' <span class="muted tiny">· ' + esc(bondTasteLine(id)) + '</span>' : '') + '</div>' + '<div class="pv-acts"><button class="btn small pv-bond" data-x="bond"' + (E.bondPlaysLeft(S) > 0 && (own.bond || 0) < E.MAX_BOND ? '' : ' disabled') + '>♥ Bond' + ((own.bond || 0) >= E.MAX_BOND ? ' · full' : ' · ' + E.bondPlaysLeft(S) + ' left today') + '</button><button class="btn small ghost" data-x="swap">Swap</button></div>' + (u.cmd < own.lvl ? '<div class="sl gold small">Fights at Lv ' + E.showLv(u.cmd) + ' until you reach Lv ' + E.showLv(E.effLv(own.lvl) - E.COMMAND_GAP) + '. A Mythos can fight at most ' + (2 * E.COMMAND_GAP) + ' levels above you.</div>' : '') + '</div></div>';
      h += '<div class="ptitle">Stats<small>In battle, with your gear and bonuses</small></div><div class="pv-stats">' +
        stat('HP', u.maxHp, mx.hp, '#5fd38a') + stat('Attack', Math.round(u.atk), Math.round(mx.atk), '#ff7a5a') + stat('Defense', Math.round(u.def), Math.round(mx.def), '#3fb8ff') +
        stat('Crit chance', u.crit + '%', 0) + stat('Call cost', a.call + ' MP', 0) + (u.ward ? stat('Ward', Math.round(u.ward * 100) + '%', 0) : '') +
        (u.aoe ? stat('Hits', 'All enemies', 0) : u.hits > 1 ? stat('Hits', u.hits + ' per attack', 0) : '') + (u.heal ? stat('Heals', 'Yes', 0) : '') + '</div>';
      h += '<div class="ptitle">Moves<small>Tap a move to see it</small></div><div class="pv-stage"><div class="fxl"></div><div class="pv-src"><div class="spr">' + artImg(spiritArt(id, F.art != null ? F.art : F.idx), 64) + '</div></div><div class="pv-tgt"><div class="spr">' + GI('stone-tower', '#9aa6c4', 54) + '</div></div></div><div class="pv-moves">' +
        '<button class="pv-move" data-mv="m-' + id + '-' + F.idx + '"><b>Attack</b><span class="tiny muted">every turn</span><div class="small">A ' + esc((el.name || '').toLowerCase()) + ' strike' + (u.aoe ? ' that hits every enemy' : '') + (u.burn ? ' that can burn' : '') + '.</div></button>' +
        abl.map(function (ab) { return '<button class="pv-move' + (ab.learned ? '' : ' locked') + '" data-mv="sp-' + esc(ab.k) + '"><b>' + esc(ab.name) + '</b><span class="tiny muted">' + (ab.learned ? 'every ' + ab.cd + ' turns' : 'learns at Lv ' + ab.at) + '</span><div class="small">' + esc(ab.desc) + '</div></button>'; }).join('') +
        (fld ? '<div class="pv-move field' + (own.lvl >= E.FIELD_LVL ? '' : ' locked') + '"><b>' + esc(fld.name) + '</b><span class="tiny muted">on the map · ' + (own.lvl >= E.FIELD_LVL ? 'learned' : 'learns at Lv ' + E.FIELD_LVL) + '</span><div class="small">' + esc(fld.desc || '') + '</div></div>' : '') + '</div>';
      return h;
    }
    var h = '<div class="panel partyview"><div class="pv-head"><button class="btn small ghost" data-x="back">\u25C0 Back to map</button><div class="ptitle">Your Party</div></div><div class="pv-row">' + ids.map(function (id) {
      var a = E.allyDef(id), own = E.ensureAlly(S.allies[id]), F = E.allyFormA(id, own);
      return '<button class="pv-card' + (id === cur ? ' on' : '') + '" data-pv="' + id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(id, F.art != null ? F.art : F.idx), 56) + '<span>' + esc(own.nick || F.name) + '</span><small>' + elBadge(a.el) + ' Lv ' + own.lvl + '</small></button>';
    }).join('') + (function () { var e = ''; for (var k = ids.length; k < slots; k++) e += '<button class="pv-card pv-add" data-add="' + k + '"><b>+</b><span>Add a Mythos</span><small>Slot ' + (k + 1) + '</small></button>'; return e; })() +
      '</div><div class="pv-detail" data-x="detail">' + (cur ? detail(cur) : '<div class="muted center" style="padding:24px 8px">Your party is empty. Tap + to add a Mythos.</div>') + '</div></div>';
    var o = openModal(h, { top: true, cls: 'pv-overlay' });
    function wire() {
      var stg = o.querySelector('.pv-stage'), busy = false;
      var animate = function (el, frames, ms, easing) { if (!el || !el.animate) return Promise.resolve(); try { return el.animate(frames, { duration: ms, easing: easing || 'ease-out' }).finished.catch(function () { }); } catch (e) { return Promise.resolve(); } };
      var PFX = stg && window.MoveFx ? window.MoveFx.make({
        spawn: function (cls, x, y, html, life) { var d = document.createElement('div'); d.className = 'fx ' + cls; d.style.left = x + 'px'; d.style.top = y + 'px'; if (html) d.innerHTML = html; stg.querySelector('.fxl').appendChild(d); setTimeout(function () { d.remove(); }, (life || 900) + 50); return d; },
        animate: animate, wait: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, spd: function () { return 1; }, skipped: function () { return false; },
        center: function (el) { var r = el.querySelector('.spr').getBoundingClientRect(), b = stg.getBoundingClientRect(); return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height }; }
      }) : null;
      Array.prototype.forEach.call(o.querySelectorAll('.pv-move[data-mv]'), function (b) { b.onclick = function () {
        if (b.classList.contains('locked')) return toast('Not learned yet.');
        Array.prototype.forEach.call(o.querySelectorAll('.pv-move'), function (x) { x.classList.toggle('on', x === b); });
        if (!PFX || busy) return; busy = true;
        var id3 = o.querySelector('.pv-card.on').getAttribute('data-pv'), a3 = E.allyDef(id3), pf = PFX.profile(b.getAttribute('data-mv'), a3.el, a3.color);
        var src = stg.querySelector('.pv-src'), tgt = stg.querySelector('.pv-tgt');
        animate(src, [{ transform: 'translateX(0)' }, { transform: 'translateX(14px)' }, { transform: 'translateX(0)' }], 260);
        Promise.resolve(PFX.play(pf, src, [tgt], false)).then(function () {
          animate(tgt, [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(6px)', filter: 'brightness(2.2)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], 240);
          busy = false;
        }, function () { busy = false; });
      }; });
      var bb = o.querySelector('[data-x=bond]'); if (bb) bb.onclick = function () { if (bb.disabled) return; var idb = o.querySelector('.pv-card.on').getAttribute('data-pv'); closeModal(o); bondGame(idb, function () { ACTIONS.partyview(idb); }); };
      var sw = o.querySelector('[data-x=swap]'); if (sw) sw.onclick = function () { var ids2 = E.ensureParty(S).ids, idw = o.querySelector('.pv-card.on').getAttribute('data-pv'); closeModal(o); ACTIONS.pslot(ids2.indexOf(idw), function (nid) { ACTIONS.partyview(nid || idw); }); };
      var big = o.querySelector('.pv-art'); if (big) big.onclick = function () { var id2 = o.querySelector('.pv-card.on').getAttribute('data-pv'); mythosCry(id2, E.allyFormA(id2, S.allies[id2])); };
    }
    Array.prototype.forEach.call(o.querySelectorAll('[data-pv]'), function (c) { c.onclick = function () {
      Array.prototype.forEach.call(o.querySelectorAll('[data-pv]'), function (x) { x.classList.toggle('on', x === c); });
      o.querySelector('[data-x=detail]').innerHTML = detail(c.getAttribute('data-pv')); wire();
    }; });
    o.querySelector('[data-x=back]').onclick = function () { closeModal(o); };
    Array.prototype.forEach.call(o.querySelectorAll('[data-add]'), function (c) { c.onclick = function () { closeModal(o); ACTIONS.pslot(+c.getAttribute('data-add'), function (nid) { ACTIONS.partyview(nid); }); }; });
    wire();
  };
  // v5.4.5: hand in finished jobs straight from the quest log
  function qlogReopen() { if (ui.qlogModal) { closeModal(ui.qlogModal); ui.qlogModal = null; } }
  ACTIONS.qturn = function (arg) {
    var a = String(arg), t = a.charAt(0), v = a.slice(2);
    if (t === 'e') {
      var p = v.split('/'), r = E.errandTurnIn(S, p[0], p[1]); if (r.error) return toast(r.error);
      E.errandTalked && E.errandTalked(S, p[0], p[1]);
      qlogReopen(); save(); sfx('coin'); buzz(40); render(); handleEvents(r.events || []); checkProgress();
      return sysMsg('Errand', 'TURNED IN', esc((E.townPerson(p[0], p[1]) || {}).name || 'They') + ' sends their thanks.<br><br>+' + r.cr + ' crystals \u00B7 +' + r.xp + ' XP' + (r.extra ? '<br>and ' + esc(r.extra) : '') + (r.merit ? '<br>+' + r.merit + ' Guild merit' : ''), '', function () { ACTIONS.qlog(); });
    }
    if (t === 'n') {
      var x = E.npcQuest(S, v); if (!x || !x.ready) return toast('Not done yet.');
      qlogReopen();
      return playScene(v, sceneFor(x.q.id, 'outro'), function () {
        var r2 = E.claimNpc(S, v); if (!r2) return;
        save(); render(); buzz(50);
        sysMsg('[ ' + r2.npc + ' ]', 'QUEST COMPLETE', '<i>' + esc(r2.done) + '</i><br><br>' + [r2.cr ? '\u25C6 +' + r2.cr : '', r2.xp ? '+' + r2.xp + ' XP' : '', r2.shards ? '\u2B22 +' + r2.shards : '', r2.potions ? '+' + r2.potions + ' potions' : ''].filter(Boolean).join(' \u00B7 ') +
          (r2.item ? '<div class="loot">' + itemRowHtml(r2.item, false) + '</div>' : ''), '', function () { ACTIONS.qlog(); });
        handleEvents(r2.events || []); checkProgress();
      });
    }
    if (t === 'b') { var b = v.split(':'); qlogReopen(); ACTIONS.bclaim(b[0] + ':' + b[1]); return ACTIONS.qlog(); }
    if (t === 'g') { qlogReopen(); ACTIONS.gorder(v); if (!ui.battle) ACTIONS.qlog(); return; }
    if (t === 's') { qlogReopen(); return ACTIONS.read(v); }
  };
  // v7.8.2: the mark under the hero, or a place on the map they stand beside
  function heroMark() {
    var w = S.world; if (!w) return null;
    var mk = E.worldMark(w.x, w.y); if (mk && !mk.out) return mk;
    var b = E.outBeside ? E.outBeside(S, ui.face || 'down') : null; return b ? b.out : mk;
  }
  function mapActHtml() {
    var w = S.world, mk = w && heroMark(); if (!mk) return '';
    if (mk.out) return outActHtml(mk);
    if (/chest|lore|shrine|nest/.test(mk.kind)) {
      var pi = E.poiInfo(S, mk); if (pi.done) return '';
      return '<button class="btn mact" data-act="poi">' + GI({ chest: 'open-treasure-chest', lore: 'scroll-unfurled', shrine: 'star-altar', nest: 'spark-spirit' }[mk.kind], '#1a1208', 18) + ' ' + { chest: 'Open it', lore: 'Read it', shrine: 'Pray', nest: 'Search the nest' }[mk.kind] + '</button>';
    }
    if (mk.kind === 'gate') {
      var g = E.GATES[mk.gate];
      return S.dungeon && S.dungeon.gi === mk.gate ? '<button class="btn mact" data-act="dopen">Continue inside</button>' : '<button class="btn mact" data-act="enter" data-arg="' + mk.gate + '">Enter \u00B7 \u03DF ' + g.cost + '</button>';
    }
    if (mk.kind === 'lair') {
      var li = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.id === mk.hunt; })[0] : null;
      return li && li.step === 4 && !li.done ? '<button class="btn mact" data-act="lgfight" data-arg="' + mk.hunt + '"' + (li.canFight ? '' : ' disabled') + '>' + GI('crown', '#1a1208', 18) + ' Face it \u00B7 \u03DF ' + 15 + '</button>' : '';
    }
    if (mk.kind === 'break') return '<button class="btn mact danger" data-act="breakfight">' + GI('dread-skull', '#fff', 18) + ' Drive them back</button>';
    if (mk.kind === 'town') return window.TOWNMAPS ? '<button class="btn mact" data-act="twenter">Walk in</button>' : '<button class="btn mact" data-act="hview" data-arg="shop">Shop</button>';
    return '';
  }
  ACTIONS.breakfight = function () {
    var mk = E.worldMark(S.world.x, S.world.y); if (!mk || mk.kind !== 'break') return;
    var r = E.startBreakWave(S, mk.rid, mk.i); if (r.error) return toast(r.error);
    save(); startBattleUi(r);
  };
  function mapActRefresh() {
    var el = document.getElementById('mactwrap'); if (el) { el.innerHTML = mapActHtml(); bind(el); }
    var fb = E.outBeside && S.world && !E.worldMark(S.world.x, S.world.y) ? E.outBeside(S, ui.face || 'down') : null;
    poleSync(document.getElementById('mhero'), !!(fb && fb.out.kind === 'fish' && fb.dir === ui.face && E.fishInfo(S).rod));
  }
  function mapStep(dx, dy, passing) {
    ui.face = dirOf(dx, dy); var hw = document.getElementById('mhero'); if (hw && hw.classList.contains('walker')) faceEl(hw, ui.face);
    var r = E.worldStep(S, dx, dy, passing);
    if (r.faced) { stopWalk(); save(); render(); return true; }
    if (r.town) { stopWalk(); enterTown(r.town.id, r.local); return true; }
    if (r.closed) { stopWalk(); buzz(20); toast(r.closed.kind === 'ferry' ? 'The ferry to the Shattered Isles will not sail until every mainland Gate is cleared.' : 'The sky lift will not rise until every Gate of the Isles is cleared.'); return true; }
    if (!r.moved) return true;
    if (hw && hw.classList.contains('walker')) stepAnim(hw);
    save();
    if (r.encounter && r.encounter.tired) {
      if (S.world.steps - mapWalk.tiredAt > 25) { mapWalk.tiredAt = S.world.steps; toast('Too tired for wild fights. Finish quests for energy.'); }
      r.encounter = null;
    }
    if (r.encounter) {
      stopWalk(); buzz(40);
      var hero = document.getElementById('mhero'); if (hero) hero.classList.add('alert');
      setTimeout(function () { startBattleUi(E.startWild(S, r.encounter)); }, 450);
      return true;
    }
    if (r.fetched) { stopWalk(); render(); buzz(50); sfx('coin'); r.fetched.forEach(function (e) { toast('Picked up ' + e.item + ' for ' + ((E.townPerson(e.town, e.id) || {}).name || 'your errand') + '.'); }); return true; }
    if (r.discover) { stopWalk(); render(); var dn = { chest: 'a hidden chest', lore: 'a lore stone', shrine: 'an old shrine', nest: 'a Mythos nest' }[r.poi.kind]; toast('You found ' + dn + '!'); buzz(40); return true; }
    if (r.poi) { render(); return true; }
    if (r.mark && r.mark.kind === 'gate') { stopWalk(); render(); mapBanner(r.mark); buzz(60); return true; }
    if (r.mark && r.mark.kind === 'break') { stopWalk(); render(); buzz([40, 30, 60]); toast('Escaped creatures are gathered here.'); return true; }
    if (r.mark && r.mark.kind === 'lair') {
      var li = E.legendInfo ? E.legendInfo(S).filter(function (x) { return x.id === r.mark.hunt; })[0] : null;
      if (li && li.known && !li.done) { stopWalk(); render(); mapBanner({ kind: 'lair', title: li.hunt.lair.charAt(0).toUpperCase() + li.hunt.lair.slice(1) }); buzz(50); return true; }
    }
    if (r.zone) { mapActRefresh(); mapLayout(true); mapHeadRefresh(); if (r.newRegion || !(S.world.zseen || {})[r.zone.zid]) { S.world.zseen = S.world.zseen || {}; S.world.zseen[r.zone.zid] = 1; mapBanner({ kind: 'zone', name: r.zone.name, region: r.zone.region, lvl: r.zone.lvl }); } return false; }
    mapActRefresh();
    mapLayout(true);
    return false;
  }
  // v7.6.1: how many of the Mythos that live in this area you have caught
  function caughtHereHtml(reg) {
    var z = reg && reg.zid != null ? areaCountOf(reg.zid) : null;
    if (!z || !z.total) return '';
    var full = z.caught >= z.total;
    return '<span class="caughthere' + (full ? ' full' : '') + '" data-act="codexhere" data-arg="' + reg.zid + '" title="Mythos caught in this area">' + GI('wolf-head', full ? '#5fd38a' : '#9fe8ff', 14) + ' <b>' + z.caught + ' / ' + z.total + '</b>' + (arguments[1] ? '' : ' Mythos caught here') + '</span>';
  }
  function mapHeadRefresh() {
    var hd = document.querySelector('.maphead'), w = S.world; if (!hd || !w) return;
    var reg = E.worldRegion(w.y, w.x), ey = hd.querySelector('.eyebrow'), ct = hd.querySelector('.ct');
    if (ey) ey.innerHTML = (reg.region && reg.region !== reg.name ? esc(reg.region.toUpperCase()) + ' \u00B7 ' : '') + zoneLine(reg);
    if (ct) ct.textContent = cap1(reg.name);
    var ch = hd.querySelector('.chwrap'); if (ch) ch.innerHTML = caughtHereHtml(reg);
  }
  ACTIONS.mv = function (arg) { stopWalk(); var d = arg.split(','); mapStep(+d[0], +d[1]); if (E.secretChant) { var sc = E.secretChant(S, +d[0], +d[1]); if (sc) { save(); secretNews(); } } };
  // ---------- v4.9: tile maps, walking sprites and walkable towns ----------
  var TW_T = 40, twTimer = null;
  function artUrl(rel) { return LIVE_ART[rel] || 'img/' + rel; }
  function heroWalkUrl() { return artUrl('walk/hero/' + portraitId() + '.webp'); }
  function walkerPos(el, x, y) { el.style.left = (x * TW_T - 4) + 'px'; el.style.top = (y * TW_T - 12) + 'px'; el.style.zIndex = 10 + y; }
  function walkerHtml(id, url, x, y, dir, extra, cls) {
    return '<div class="walker d-' + (dir || 'down') + (cls ? ' ' + cls : '') + '" id="' + id + '" style="left:' + (x * TW_T - 4) + 'px;top:' + (y * TW_T - 12) + 'px;z-index:' + (10 + y) + ';background-image:url(&quot;' + url + '&quot;)">' + (extra || '') + '</div>';
  }
  function dirOf(dx, dy) { return dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right'; }
  function faceEl(el, dir) { if (!el) return; el.className = el.className.replace(/\bd-(down|up|left|right)\b/, 'd-' + dir); }
  function stepAnim(el) {
    if (!el) return; el.classList.add('walking');
    clearTimeout(el._wt); el._wt = setTimeout(function () { el.classList.remove('walking'); }, 260);
  }
  // v7.0: the town you are in, or else the last one you walked through
  function landTownId() {
    if (S.tw) return String(S.tw.map).split(':')[0];
    var w = S.world; if (w && w.lastTown && E.worldTownById && E.worldTownById(w.lastTown)) return w.lastTown;
    var reg = w && E.worldRegion ? E.worldRegion(w.y, w.x) : null;
    return reg && reg.hub && w && (w.towns || {})[reg.hub] ? reg.hub : 'veyl';
  }
  // v5.2: the guild hall in town grows with your guild rank (5 looks)
  function guildTier() { var G = S.guild; if (!G) return 0; return [0, 1, 1, 2, 3, 3, 4][Math.max(0, Math.min(6, G.rank | 0))]; }
  function twResolve(key) {
    var T = window.TOWNMAPS || {}, p = String(key).split(':'), gt = guildTier();
    if (p[1] === 'guild' && T['guild@t' + gt]) return T['guild@t' + gt];
    var m = T[key]; if (!m) return null;
    if (m.grids && m._gt !== gt) { m.grid = m.grids[gt]; m._gt = gt; m._homes = null; m._pois = null; m._ispots = null; m._outc = null; }
    if (!p[1] && m._outc !== gt) twOutCounters(m, p[0], gt);
    return m;
  }
  // v7.8.2: the town's centrepiece and the water beside its piers are places to use
  function twOutCounters(m, tid, gt) {
    m._outc = gt;
    m.counters = (m.counters || []).filter(function (c) { return c.act !== 'centre' && c.act !== 'fish'; });
    var hasC = E.townCentre && E.townCentre(S, tid);
    for (var y = 0; y < m.rows; y++) for (var x = 0; x < m.cols; x++) {
      var c = m.grid[y].charAt(x);
      if (c === 'w' && hasC) m.counters.push({ x: x, y: y, act: 'centre' });
      if (c === '~' && E.fishCast) {
        var pier = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(function (d) { var r = m.grid[y + d[1]]; return r && r.charAt(x + d[0]) === '='; });
        if (pier) m.counters.push({ x: x, y: y, act: 'fish' });
      }
    }
  }
  function twMap() { return S.tw && window.TOWNMAPS ? twResolve(S.tw.map) : null; }
  function twTown() { return S.tw ? S.tw.map.split(':')[0] : null; }
  function twKind() { var p = S.tw ? S.tw.map.split(':') : []; return p[1] || null; }
  function twWalkable(m, x, y) { return x >= 0 && y >= 0 && x < m.cols && y < m.rows && '.,=F_X'.indexOf(m.grid[y].charAt(x)) >= 0; }
  function twDoorAt(m, x, y) { var c = x >= 0 && y >= 0 && x < m.cols && y < m.rows ? m.grid[y].charAt(x) : ''; return /^[a-z]$/.test(c) ? (m.doors || []).filter(function (d) { return d.ch === c; })[0] || { ch: c, kind: 'house' } : null; }
  function twCounterAt(m, x, y) { return (m.counters || []).filter(function (c) { return c.x === x && c.y === y && !c.who; })[0] || null; }
  var KEEPER = { shop: ['shopkeep', 'Shopkeeper'], inn: ['innkeep', 'Innkeeper'], guild: ['clerk', 'Guild clerk'] };
  // the people standing in the place you are in: townsfolk wander near a home spot; Haven people and keepers stay put
  // v5.4.3: at most 12 people outdoors in a town. The rest live indoors: guild staff in the guild hall,
  // everyone else in the inn, the shop, the chapel or a home, standing at a fixed spot.
  var TW_MAX_OUT = 12;
  function twBadge(tid, p0) {
    var er = E.errandInfo ? E.errandInfo(S, tid, p0.id) : null, dv = E.errandList ? E.errandList(S).some(function (x) { return (x.e.k === 'deliver' || x.e.k === 'travel') && !x.e.delivered && (x.e.ttown || x.e.town) === tid && x.e.target === p0.id; }) : false;
    return er && er.ready ? '\u2713' : dv ? '\u2709' : er && er.offer && !er.full ? '!' : E.townTalkedToday(S, tid, p0.id) ? '' : '\u2026';
  }
  function twOutdoorFixed(tid) {
    var m = window.TOWNMAPS && window.TOWNMAPS[tid], n = 0;
    if (tid === 'veyl' && E.NPCS && m) E.NPCS.forEach(function (x) { if (m.spots && m.spots[x.id] && E._i.plv(S) >= x.lvl) n++; });
    if (tid === 'veyl' && E.visitorInfo && E.visitorInfo(S) && m && m.spots && m.spots.visitor) n++;
    return n;
  }
  function twPlacement(tid) {
    var t = E.TOWNS && E.TOWNS[tid], T = window.TOWNMAPS || {}; if (!t) return { out: {}, inside: {} };
    var budget = Math.max(0, TW_MAX_OUT - twOutdoorFixed(tid)), sm0 = E.smith ? E.smith(tid) : null, ppl = (E.townPeople ? E.townPeople(S, tid) : t.people).filter(function (p) { return !(sm0 && sm0.folk && p.id === sm0.id && (p.home || tid) === tid); });
    var hasGuild = ((T[tid] && T[tid].doors) || []).some(function (d) { return d.kind === 'guild'; });
    var order = ppl.filter(function (p) { return p.rank !== -1; }).concat(ppl.filter(function (p) { return p.rank === -1; }));
    var out = {}, inside = {}, rooms = ['inn', 'house0', 'house1', 'house2', 'shop', 'chapel'].filter(function (k) { return T[tid + ':' + k]; }), ri = 0;
    order.forEach(function (p, i) {
      if (i < budget) { out[p.id] = 1; return; }
      var kind = p.rank === -1 && hasGuild && T['guild@t0'] ? 'guild' : rooms[(ri++) % Math.max(1, rooms.length)];
      if (kind) inside[p.id] = kind;
    });
    return { out: out, inside: inside };
  }
  // v5.6.2: indoor spots are only floor you can walk to from the door, never the doorway itself or the
  // tiles around it, and never the spot in front of a counter, so nobody blocks the way in or out.
  function twIndoorSpots(m) {
    if (m._ispots) return m._ispots;
    var bad = {}, a = [], sx = m.start[0], sy = m.start[1];
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) bad[(sx + dx) + ',' + (sy + dy)] = 1;
    (m.counters || []).forEach(function (c) { bad[c.x + ',' + c.y] = 1; bad[c.x + ',' + (c.y + 1)] = 1; bad[c.x + ',' + (c.y - 1)] = 1; });
    if (m.spots && m.spots.keeper) { var kx = m.spots.keeper[0], ky = m.spots.keeper[1]; bad[kx + ',' + ky] = 1; bad[kx + ',' + (ky + 1)] = 1; }
    var reach = twReach(m, [sx, sy]);
    for (var y = 1; y < m.rows - 1; y++) for (var x = 1; x < m.cols - 1; x++) if (reach[x + ',' + y] && !bad[x + ',' + y] && m.grid[y].charAt(x) !== 'X') a.push([x, y]);
    return (m._ispots = a);
  }
  function twReach(m, from) {
    var seen = {}, q = [from]; seen[from[0] + ',' + from[1]] = 1;
    while (q.length) {
      var c = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny;
        if (seen[k] || !twWalkable(m, nx, ny) || m.grid[ny].charAt(nx) === 'X') return;
        seen[k] = 1; q.push([nx, ny]);
      });
    }
    return seen;
  }
  function twPeople() {
    var m = twMap(), tid = twTown(), kind = twKind(), out = [];
    if (!m) return out;
    ui.twPos = ui.twPos || {};
    if (kind) {
      var kp = KEEPER[kind], sp = m.spots && m.spots.keeper, sm = kind === 'smith' && E.smith ? E.smith(tid) : null;
      if (sm && sm.nowalk) { /* v7.8.3: this smith's walking sprite comes later; the counter still opens the forge */ }
      else if (sm && sp) out.push({ key: 'k:smith', kind: 'keeper', id: sm.id, name: sm.name, url: artUrl(sm.walk), x: sp[0], y: sp[1], dir: 'down', act: 'smith' });
      else if (kp && sp) out.push({ key: 'k:' + kind, kind: 'keeper', id: kp[0], name: kp[1], url: artUrl('walk/npcs/' + kp[0] + '.webp'), x: sp[0], y: sp[1], dir: 'down', act: kind });
      var pl = twPlacement(tid), t0 = E.TOWNS && E.TOWNS[tid], spots = twIndoorSpots(m), used = {};
      out.forEach(function (o) { used[o.x + ',' + o.y] = 1; });
      // v5.6.2: indoor townsfolk walk around the room like the people outside (keepers stay at their counter)
      if (t0) (E.townPeople ? E.townPeople(S, tid) : t0.people).forEach(function (p0) {
        if (pl.inside[p0.id] !== kind) return;
        var home = p0.home || tid, key = 't:' + home + '/' + p0.id, pk = 'i:' + S.tw.map + '/' + p0.id, pos = ui.twPos[pk];
        if (pos && !spots.some(function (q) { return q[0] === pos.x && q[1] === pos.y; }) && !(pos.path && pos.path.length)) pos = null;
        if (!pos || used[pos.x + ',' + pos.y]) {
          pos = null;
          var h = 0; for (var c = 0; c < p0.id.length; c++) h = (h * 31 + p0.id.charCodeAt(c)) >>> 0;
          for (var k = 0; k < spots.length; k++) { var q = spots[(h + k * 5) % spots.length]; if (!used[q[0] + ',' + q[1]]) { pos = { x: q[0], y: q[1], dir: 'down', indoor: 1 }; break; } }
          if (!pos) return;
          ui.twPos[pk] = pos;
        }
        used[pos.x + ',' + pos.y] = 1;
        out.push({ key: key, kind: 'town', id: p0.id, home: home, name: p0.name, url: artUrl('walk/town/' + home + '/' + p0.id + '.webp'), x: pos.x, y: pos.y, dir: pos.dir || 'down', pos: pos, badge: twBadge(home, p0) });
      });
      return out;
    }
    if (tid === 'veyl' && E.NPCS) E.NPCS.forEach(function (n) {
      var sp = m.spots && m.spots[n.id]; if (!sp || E._i.plv(S) < n.lvl) return;
      if (E.smith && E.smith(tid) && E.smith(tid).id === n.id) return; // v7.8.3: the smith stands at the forge
      var x = E.npcQuest(S, n.id), badge = x && x.ready ? '\u2713' : x && !x.st.on && !x.finished && !x.dailyDone ? '!' : '';
      out.push({ key: 'n:' + n.id, kind: 'npc', id: n.id, name: n.name, url: artUrl('walk/npcs/' + n.id + '.webp'), x: sp[0], y: sp[1], dir: 'down', badge: badge });
    });
    var vi = tid === 'veyl' && E.visitorInfo ? E.visitorInfo(S) : null;
    if (vi && m.spots && m.spots.visitor) out.push({ key: 'v:' + vi.v.id, kind: 'visitor', id: vi.v.id, name: vi.v.name, url: artUrl('walk/npcs/' + vi.v.id + '.webp'), x: m.spots.visitor[0], y: m.spots.visitor[1], dir: 'down', badge: vi.st.done ? '' : '!' });
    var t = E.TOWNS && E.TOWNS[tid];
    if (t) {
      var taken = {}; out.forEach(function (p) { taken[p.x + ',' + p.y] = 1; });
      taken[m.start[0] + ',' + m.start[1]] = 1;
      var cand = twHomes(m), plo = twPlacement(tid).out;
      (E.townPeople ? E.townPeople(S, tid) : t.people).forEach(function (p0, i) {
        if (!plo[p0.id]) return;
        var home = p0.home || tid, key = 't:' + home + '/' + p0.id, pos = ui.twPos[key];
        if (!pos) {
          var h = 0; for (var c = 0; c < p0.id.length; c++) h = (h * 31 + p0.id.charCodeAt(c)) >>> 0;
          for (var k = 0; k < cand.length; k++) { var q = cand[(h + k * 7) % cand.length]; if (!taken[q[0] + ',' + q[1]]) { pos = { x: q[0], y: q[1], hx: q[0], hy: q[1], dir: 'down' }; break; } }
          if (!pos) return;
          ui.twPos[key] = pos;
        }
        taken[pos.x + ',' + pos.y] = 1;
        var bdg = twBadge(home, p0);
        out.push({ key: key, kind: 'town', id: p0.id, home: home, name: p0.name, url: artUrl('walk/town/' + home + '/' + p0.id + '.webp'), x: pos.x, y: pos.y, dir: pos.dir, pos: pos, badge: bdg });
      });
    }
    return out;
  }
  function twHomes(m) {
    if (m._homes) return m._homes;
    var bad = {}, a = [];
    (m.doors || []).forEach(function (d) { for (var dy = -1; dy <= 2; dy++) for (var dx = -1; dx <= 1; dx++) bad[(d.x + dx) + ',' + (d.y + dy)] = 1; });
    (m.exits || []).forEach(function (e) { for (var dy = -1; dy <= 2; dy++) for (var dx = -1; dx <= 1; dx++) bad[(e[0] + dx) + ',' + (e[1] + dy)] = 1; });
    for (var y = 1; y < m.rows - 1; y++) for (var x = 1; x < m.cols - 1; x++) {
      var c = m.grid[y].charAt(x);
      if ('.,F'.indexOf(c) >= 0 && !bad[x + ',' + y]) a.push([x, y]);
    }
    m._homes = a; return a;
  }
  function twPersonAt(x, y) { return twPeople().filter(function (p) { return p.x === x && p.y === y; })[0] || null; }
  function placeName(m, tid, kind) {
    if (!kind) return m.name;
    if (/^house/.test(kind)) return (m && m.name) || 'A home in town';
    var d = (window.TOWNMAPS[tid].doors || []).filter(function (x) { return x.kind === kind; })[0];
    if (kind === 'guild' && m && m.name && window.TOWNMAPS['guild@t0']) return m.name;
    return d && d.label ? d.label : kind;
  }
  function townView() {
    var m = twMap(); if (!m) { S.tw = null; return mapView(); }
    var tid = twTown(), kind = twKind(), T = TW_T, w = S.tw;
    if (!twWalkable(m, w.x, w.y) && !twDoorAt(m, w.x, w.y)) { w.x = m.start[0]; w.y = m.start[1]; }
    var bg = kind === 'guild' && window.TOWNMAPS['guild@t0'] ? 'map/in_guild_t' + guildTier() + '.webp' : kind ? 'map/in_' + kind + '_' + tid + '.webp' : 'map/town_' + tid + '.webp';
    // v7.8: the same slim bar as the world map, so the town map gets the room (the walking tip lives in the town's welcome note)
    var h = '<div class="panel maphead slim"><div class="mh-row"><div class="mh-txt"><div class="eyebrow">' + (kind ? esc(window.TOWNMAPS[tid].name).toUpperCase() : 'TOWN \u00B7 SAFE') + '</div><div class="ct">' + esc(placeName(m, tid, kind)) + '</div></div>' +
      '<div class="mh-btns">' + (kind ? '<button class="btn small ghost" data-act="twout" title="Go outside">' + PIC('gate', 20) + '<span>Outside</span></button>' : '<button class="btn small" data-act="worldmap" title="World map">' + PIC('map', 20) + '<span>Map</span></button><button class="btn small ghost" data-act="twleave" title="Leave town">' + PIC('travel', 20) + '<span>Leave</span></button>') + '</div></div></div>';
    h += '<div class="mapview twview" id="twview"><div class="mapinner" id="twinner" style="width:' + m.cols * T + 'px;height:' + m.rows * T + 'px;background-image:url(&quot;' + artUrl(bg) + '&quot;)">';
    var gtd = !kind && m.guild && m.guild[guildTier()];
    if (gtd) h += '<img class="twguild" alt="" src="' + artUrl('map/guild_' + tid + '_t' + guildTier() + '.webp') + '" style="left:' + gtd.px * T + 'px;top:' + gtd.py * T + 'px;width:' + gtd.pw * T + 'px;height:' + gtd.ph * T + 'px;z-index:' + (10 + gtd.y + gtd.h - 1) + '">';
    twPeople().forEach(function (p) { h += walkerHtml('tw_' + p.key.replace(/[^a-z0-9]/gi, '_'), p.url, p.x, p.y, p.dir, p.badge ? '<i class="wbadge' + (p.badge === '\u2713' ? ' turnin' : p.badge === '!' || p.badge === '\u2709' ? ' gold' : '') + '">' + p.badge + '</i>' : '', 'npcw'); });
    if (tid === 'veyl' && !kind && E.heartOpen && E.heartOpen(S)) h += '<div class="heartglow" style="left:' + 12 * T + 'px;top:' + 18.5 * T + 'px;width:' + 2 * T + 'px;height:' + 3 * T + 'px"></div>';
    h += walkerHtml('twhero', heroWalkUrl(), w.x, w.y, w.dir || 'down', twPoleOn() ? '<i class="hpole"></i>' : '', 'herow' + (twPoleOn() ? ' fishing' : ''));
    if (!kind) h += '<div class="mtop" style="width:' + m.cols * T + 'px;height:' + m.rows * T + 'px;background-image:url(&quot;' + artUrl('map/town_' + tid + '_top.webp') + '&quot;)"></div>';
    h += '</div><div class="dpad mdpad"><button class="btn" data-act="tmv" data-arg="0,-1">\u25B2</button><button class="btn" data-act="tmv" data-arg="-1,0">\u25C0</button><button class="btn" data-act="tmv" data-arg="1,0">\u25B6</button><button class="btn" data-act="tmv" data-arg="0,1">\u25BC</button></div></div>';
    h = h.replace(/<\/div><div class="dpad mdpad">/, '</div><div class="mactwrap" id="twnear">' + twNearHtml() + '</div>' + qlogBtn() + '<div class="dpad mdpad">');
    setTimeout(function () { twLayout(false); twWander(); }, 0);
    return h;
  }
  // a panel with whatever is next to you, so a tap works as well as walking into it
  function twNearHtml() {
    var m = twMap(); if (!m) return '';
    var w = S.tw, rows = [], seen = {};
    [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(function (d) {
      var x = w.x + d[0], y = w.y + d[1], p = twPersonAt(x, y), c = twCounterAt(m, x, y), dr = twDoorAt(m, x, y);
      if (p && !seen[p.key]) { seen[p.key] = 1; rows.push('<button class="btn mact" data-act="twtalk" data-arg="' + x + ',' + y + '">Talk to ' + esc(p.name.split(' ')[0]) + '</button>'); }
      else if (c && !seen['c' + c.act]) { seen['c' + c.act] = 1; rows.push('<button class="btn mact" data-act="twtalk" data-arg="' + x + ',' + y + '">' + ({ home: 'Say hello', shop: 'Shop', smith: 'Forge', guild: 'Guild desk', inn: 'Innkeeper', arena: 'Arena board', pray: 'Light a candle', fish: 'Cast a line \u00B7 \u03DF ' + (E.FISH_CAST_COST || 2), centre: (E.townCentre(S, twTown()) || {}).name || 'Look' }[c.act] || 'Use') + '</button>'); }
      else if (dr && !seen['d' + dr.ch]) { seen['d' + dr.ch] = 1; rows.push('<button class="btn mact" data-act="twtalk" data-arg="' + x + ',' + y + '">' + (/shop|inn|guild|chapel/.test(dr.kind) ? 'Enter ' + esc(dr.label || dr.kind) : dr.kind === 'house' ? 'Enter home' : 'Knock') + '</button>'); }
    });
    if (twTown() === 'veyl' && !twKind() && E.heartOpen && E.heartOpen(S) && w.y >= 18 && (w.x === 12 || w.x === 13)) rows.unshift('<button class="btn mact gold" data-act="heartgo">' + GI('sun', '#1a1208', 18) + ' Step into the light</button>');
    return rows.slice(0, 2).join('');
  }
  // v7.8.2: the hero holds a fishing pole while facing a fishing spot (town piers and the map)
  function poleSync(el, on) {
    if (!el) return; var has = el.querySelector('.hpole');
    if (on && !has) { var i = document.createElement('i'); i.className = 'hpole'; el.appendChild(i); el.classList.add('fishing'); }
    else if (!on && has) { has.remove(); el.classList.remove('fishing'); }
  }
  function twPoleOn() {
    var m = twMap(), w = S.tw; if (!m || !w || !E.fishInfo || !E.fishInfo(S).rod) return false;
    var D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[w.dir || 'down'], c = twCounterAt(m, w.x + D[0], w.y + D[1]);
    return !!(c && c.act === 'fish');
  }
  function twRefreshNear() { var n = document.getElementById('twnear'); if (n) { n.innerHTML = twNearHtml(); bind(n); } poleSync(document.getElementById('twhero'), twPoleOn()); }
  function twLayout(smooth) {
    var vw = document.getElementById('twview'), inner = document.getElementById('twinner'), m = twMap();
    if (!vw || !inner || !m) return;
    fitMapHeight(vw);
    var T = TW_T, w = S.tw, width = vw.clientWidth || 360, height = vw.clientHeight || 420;
    var sc = twKind() ? Math.min(width / (m.cols * T), height / (m.rows * T)) : width / (9 * T);
    var mw = m.cols * T * sc, mh = m.rows * T * sc;
    var tx = width / 2 - (w.x + 0.5) * T * sc, ty = height / 2 - (w.y + 0.5) * T * sc;
    tx = mw <= width ? (width - mw) / 2 : Math.min(0, Math.max(width - mw, tx));
    ty = mh <= height ? (height - mh) / 2 : Math.min(0, Math.max(height - mh, ty));
    inner.style.transition = smooth ? 'transform .16s linear' : 'none';
    inner.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')';
    var hero = document.getElementById('twhero'); if (hero) walkerPos(hero, w.x, w.y);
    if (!vw._bound) {
      vw._bound = true;
      vw.onclick = function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('.mactwrap, .qlogbtn')) return;
        var pad = document.querySelector('.mdpad');
        if (pad) { var pr = pad.getBoundingClientRect(), dz = 30; if (ev.clientX >= pr.left - dz && ev.clientX <= pr.right + dz && ev.clientY >= pr.top - dz && ev.clientY <= pr.bottom + dz) return; }
        var r = vw.getBoundingClientRect(), mm = /translate\(([-\d.]+)px,\s*([-\d.]+)px\) scale\(([\d.]+)\)/.exec(inner.style.transform || '');
        if (!mm) return;
        twWalkTo(Math.floor((ev.clientX - r.left - +mm[1]) / (+mm[3] * T)), Math.floor((ev.clientY - r.top - +mm[2]) / (+mm[3] * T)));
      };
    }
  }
  function twStop() { clearTimeout(ui.twWalkT); ui.twWalkT = null; }
  function twWalkTo(tx, ty) {
    twStop();
    var m = twMap(); if (!m) return;
    var w = S.tw, occ = {};
    twPeople().forEach(function (p) { occ[p.x + ',' + p.y] = 1; });
    var target = twWalkable(m, tx, ty) && !occ[tx + ',' + ty] ? [[tx, ty]] : [[tx, ty - 1], [tx - 1, ty], [tx + 1, ty], [tx, ty + 1]].filter(function (q) { return twWalkable(m, q[0], q[1]) && !occ[q[0] + ',' + q[1]] && m.grid[q[1]].charAt(q[0]) !== 'X'; });
    var interact = !(twWalkable(m, tx, ty) && !occ[tx + ',' + ty]);
    if (!target.length) return;
    var goal = {}; target.forEach(function (q) { goal[q[0] + ',' + q[1]] = 1; });
    var prev = {}, q = [[w.x, w.y]], seen = {}, end = null; seen[w.x + ',' + w.y] = 1;
    while (q.length) {
      var c = q.shift(); if (goal[c[0] + ',' + c[1]]) { end = c; break; }
      [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny;
        if (seen[k] || !twWalkable(m, nx, ny) || occ[k]) return;
        if (m.grid[ny].charAt(nx) === 'X' && !goal[k]) return;
        seen[k] = 1; prev[k] = c; q.push([nx, ny]);
      });
    }
    if (!end) { toast('You can\'t walk there.'); return; }
    var path = [], cur = end;
    while (cur && !(cur[0] === w.x && cur[1] === w.y)) { var pv = prev[cur[0] + ',' + cur[1]]; path.unshift([cur[0] - pv[0], cur[1] - pv[1]]); cur = pv; }
    if (interact && !twDoorAt(m, tx, ty)) path.push([tx - end[0], ty - end[1]]);  // v5.4.3: tapping a building walks you to its door; the interact button takes you in
    var i = 0;
    (function next() {
      if (i >= path.length || ui.tab !== 'hunt' || !document.getElementById('twview')) { ui.twWalkT = null; return; }
      var stop = twStep(path[i][0], path[i][1]); i++;
      if (!stop) ui.twWalkT = setTimeout(next, 170);
    })();
  }
  /** Moves one tile in a town or a building. Returns true when walking should stop. */
  function twStep(dx, dy) {
    var m = twMap(); if (!m) return true;
    var w = S.tw, nx = w.x + dx, ny = w.y + dy, hero = document.getElementById('twhero');
    w.dir = dirOf(dx, dy); faceEl(hero, w.dir);
    var p = twPersonAt(nx, ny); if (p) { twInteract(p); return true; }
    var c = twCounterAt(m, nx, ny); if (c) { twCounter(c.act); return true; }
    var dr = twDoorAt(m, nx, ny); if (dr) { if (dx === 0 && dy === -1) twDoor(dr); else buzz(10); return true; }  // v5.4.3: only through the front of the door
    if (!twWalkable(m, nx, ny)) { buzz(10); return true; }
    w.x = nx; w.y = ny; save();
    if (m.grid[ny].charAt(nx) === 'X') {
      if (twKind()) ACTIONS.twout(); else ACTIONS.twleave();
      return true;
    }
    if (hero) { walkerPos(hero, nx, ny); stepAnim(hero); }
    twLayout(true); twRefreshNear();
    return false;
  }
  function twInteract(p) {
    twStop();
    var hero = document.getElementById('twhero');
    var el = document.getElementById('tw_' + p.key.replace(/[^a-z0-9]/gi, '_'));
    if (el && p.pos) { p.pos.dir = dirOf(S.tw.x - p.x, S.tw.y - p.y); faceEl(el, p.pos.dir); }
    if (p.kind === 'town') personModal(p.home || twTown(), p.id);
    else if (p.kind === 'npc') ACTIONS.npc(p.id);
    else if (p.kind === 'visitor') ACTIONS.visitor();
    else if (p.kind === 'keeper') twCounter(p.act);
  }
  var INN_LINES = [
    'Energy comes back one point every six minutes, even while you sleep. Finish quests for the rest.',
    'Hunters who clear every daily from Monday to Sunday get a crack at the weekly boss.',
    'A Gate cleared once can be run again on Hard. Better loot, meaner bosses.',
    'Mythos learn field abilities at level ten. Some paths on the map only open with them.',
    'Talk to folk around town once a day. Some of them are worth recruiting for the guild.',
    'Treasure chests move every night. Keep your eyes open on the road.',
    'Raid bosses change every three days. Hit them hard while they are here.',
    'Weaken a wild Mythos before you throw a seal. Nobody wants to be caught at full strength.'
  ];
  function twCounter(act) {
    twStop();
    if (act === 'smith') { ui.smithTown = twTown(); ui.smithTab = ui.smithTab || 'stock'; ui.hview = 'smith'; render(); var mns = $('#main'); if (mns) mns.scrollTop = 0; return; }
    if (act === 'shop' || act === 'guild') { ui.hview = act; render(); var mn = $('#main'); if (mn) mn.scrollTop = 0; return; }
    if (act === 'arena') { ui.hview = 'arena'; render(); var mn2 = $('#main'); if (mn2) mn2.scrollTop = 0; return; }
    if (act === 'inn') { sysMsg('[ ' + placeName(twMap(), twTown(), 'inn') + ' ]', 'THE INNKEEPER', esc(INN_LINES[Math.floor(Math.random() * INN_LINES.length)])); return; }
    if (act === 'pray') { sfx('quest'); toast('You light a candle. The harbor feels a little calmer.'); }
    if (act === 'centre') { centreModal(twTown()); return; }
    if (act === 'fish') { if (!E.fishInfo(S).rod) { toast(twTown() === 'veyl' ? 'You need a fishing pole. Netta the net weaver can help you make one.' : 'You need a fishing pole. Netta Brine in Veyl Harbor can help you make one.'); return; } fishCastUi({ region: E.townRegion(twTown()), town: twTown() }); return; }
    if (act === 'home') {
      // v5.4.2: the family in each home offers a small gift once a day
      var hk = twTown() + ':' + (S.tw.door || twKind()), day = E.dayKey();
      S.homes = S.homes || {};
      if (S.homes[hk] === day) { toast(HOME_LINES[(hk.length + new Date().getHours()) % HOME_LINES.length]); return; }
      S.homes[hk] = day; var r = Math.random(), msg;
      if (r < 0.45) { var c = 8 + Math.floor(Math.random() * 10); S.player.crystals += c; msg = 'The family insists you take a little something: \u25C6 ' + c + ' crystals.'; }
      else if (r < 0.8) { S.player.potions = (S.player.potions | 0) + 1; msg = 'They press a warm potion into your hands for the road.'; }
      else { S.player.energy = Math.min(100, (S.player.energy | 0) + 10); msg = 'You sit by the fire for a while and feel rested (+10 energy).'; }
      save(); sfx('coin'); sysMsg('[ ' + esc(placeName(twMap(), twTown(), twKind())) + ' ]', 'A WARM WELCOME', esc(msg)); renderHeader();
    }
  }
  var HOME_LINES = ['"Come back tomorrow, we will have something for you."', 'The kettle is on, but the gift basket is empty today.', 'A child waves at you from behind the table.', '"Mind the cat. She bites guild members."'];
  var LOCKED = ['The door is locked. Someone inside is humming.', 'Locked. A dog barks once, then thinks better of it.', 'Nobody answers. It smells like fresh bread.', 'A voice calls out: "We gave at the shrine!"'];
  function twDoor(d) {
    twStop();
    var tid = twTown(), kind = d.kind === 'house' ? 'house' + (d.ch.charCodeAt(0) % 3) : d.kind, inner = twResolve(tid + ':' + kind);
    if (!inner || !/shop|inn|guild|chapel|house|smith/.test(kind)) { toast(LOCKED[(d.ch.charCodeAt(0) + new Date().getDate()) % LOCKED.length]); buzz(15); return; }
    S.tw = { map: tid + ':' + kind, x: inner.start[0], y: inner.start[1], dir: 'up', back: [d.x, d.y + 1], door: d.ch }; save(); sfx('tap'); render();
  }
  // v5.2: townsfolk walk their own routes between places in town (doors, the fountain, the docks, lamps), pause, then go on
  function twPois(m) {
    if (m._pois) return m._pois;
    var a = [];
    (m.doors || []).forEach(function (d) { if (d.y + 1 < m.rows) a.push([d.x, d.y + 1]); });
    for (var y = 1; y < m.rows - 1; y++) for (var x = 1; x < m.cols - 1; x++) {
      var c = m.grid[y].charAt(x);
      if ((c === ',' || c === '=') && ((x * 7 + y * 13) % 11 === 0)) a.push([x, y]);
      if ('wLb'.indexOf(c) >= 0) [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if ('.,F'.indexOf(m.grid[ny].charAt(nx)) >= 0) a.push([nx, ny]); });
    }
    m._pois = a.filter(function (q) { return twWalkable(m, q[0], q[1]) && m.grid[q[1]].charAt(q[0]) !== 'X'; }); return m._pois;
  }
  function twPath(m, from, to, occ) {
    var prev = {}, q = [from], seen = {}; seen[from[0] + ',' + from[1]] = 1;
    while (q.length) {
      var c = q.shift(); if (c[0] === to[0] && c[1] === to[1]) break;
      for (var i = 0; i < 4; i++) {
        var d = [[0, -1], [-1, 0], [1, 0], [0, 1]][i], nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny;
        if (seen[k] || !twWalkable(m, nx, ny) || m.grid[ny].charAt(nx) === 'X') continue;
        seen[k] = 1; prev[k] = c; q.push([nx, ny]);
      }
    }
    if (!seen[to[0] + ',' + to[1]]) return null;
    var path = [], cur = to;
    while (cur && !(cur[0] === from[0] && cur[1] === from[1])) { path.unshift(cur); cur = prev[cur[0] + ',' + cur[1]]; }
    return path;
  }
  function twWander() {
    clearInterval(twTimer);
    if (!document.getElementById('twview')) return;
    var room0 = S.tw && S.tw.map;
    twTimer = setInterval(function () {
      var m = twMap(), inside = !!twKind();
      if (!m || !document.getElementById('twview') || ui.tab !== 'hunt' || (S.tw && S.tw.map) !== room0) { clearInterval(twTimer); return; }
      var ps = twPeople(), movers = ps.filter(function (p) { return p.kind === 'town'; }), pois = inside ? twIndoorSpots(m) : twPois(m), moved = false;
      if (!movers.length || !pois.length) return;
      var occ = {}; ps.forEach(function (o) { occ[o.x + ',' + o.y] = o.key; }); occ[S.tw.x + ',' + S.tw.y] = 'hero';
      movers.forEach(function (p) {
        var pos = p.pos; if (!pos) return;
        if (pos.wait > 0) { pos.wait--; return; }
        if (!pos.path || !pos.path.length) {
          var h = 0; for (var c = 0; c < p.id.length; c++) h = (h * 31 + p.id.charCodeAt(c)) >>> 0;
          var tgt = pois[(h + (pos.leg = (pos.leg || 0) + 1) * 5 + Math.floor(Math.random() * 3)) % pois.length];
          pos.path = twPath(m, [pos.x, pos.y], tgt) || [];
          if (!inside && pos.path.length > 18) pos.path = pos.path.slice(0, 18); // indoors a walk always ends on open floor, never by the door
          if (!pos.path.length) { pos.wait = 4; return; }
        }
        var nx = pos.path[0][0], ny = pos.path[0][1], el = document.getElementById('tw_' + p.key.replace(/[^a-z0-9]/gi, '_'));
        pos.dir = dirOf(nx - pos.x, ny - pos.y); faceEl(el, pos.dir);
        if (occ[nx + ',' + ny]) { pos.blocked = (pos.blocked || 0) + 1; if (pos.blocked > 3) { pos.path = null; pos.blocked = 0; pos.wait = 2; } return; }
        pos.blocked = 0; delete occ[pos.x + ',' + pos.y]; pos.x = nx; pos.y = ny; occ[nx + ',' + ny] = p.key; pos.path.shift(); moved = true;
        if (!pos.path.length) pos.wait = 4 + Math.floor(Math.random() * 8);
        if (el) { walkerPos(el, nx, ny); stepAnim(el); }
      });
      if (moved) twRefreshNear();
    }, 1040);
  }
  ACTIONS.tmv = function (arg) { twStop(); var d = arg.split(','); twStep(+d[0], +d[1]); if (E.secretChant && S.tw && !twKind()) { var sc = E.secretChant(S, +d[0], +d[1]); if (sc) { save(); secretNews(); } } };
  ACTIONS.twtalk = function (arg) {
    var d = String(arg).split(','), x = +d[0], y = +d[1], m = twMap(); if (!m) return;
    S.tw.dir = dirOf(x - S.tw.x, y - S.tw.y); faceEl(document.getElementById('twhero'), S.tw.dir);
    var p = twPersonAt(x, y); if (p) return twInteract(p);
    var c = twCounterAt(m, x, y); if (c) return twCounter(c.act);
    var dr = twDoorAt(m, x, y); if (dr) return twDoor(dr);
  };
  ACTIONS.twenter = function () { enterTown(landTownId()); };
  ACTIONS.twout = function () {
    var tid = twTown(), kind = twKind(), m = twResolve(tid), back = S.tw && S.tw.back, dch = S.tw && S.tw.door, d = (m.doors || []).filter(function (x) { return dch ? x.ch === dch : (x.kind === kind || (/^house/.test(kind) && x.kind === 'house')); })[0];
    S.tw = back ? { map: tid, x: back[0], y: back[1], dir: 'down' } : d ? { map: tid, x: d.x, y: d.y + 1, dir: 'down' } : { map: tid, x: m.start[0], y: m.start[1], dir: 'down' };
    save(); render();
  };
  // v7.0: leaving a town puts you on the map just outside the gate you walked out of
  ACTIONS.twleave = function () {
    twStop(); clearInterval(twTimer);
    var tid = twTown(), t = E.worldTownById ? E.worldTownById(tid) : null, w = E.worldEnsure(S), lx = S.tw ? S.tw.x : -1, ly = S.tw ? S.tw.y : -1;
    if (t) {
      var best = t.exits[0], bd = 1e9;
      t.exits.forEach(function (e) { var d = Math.abs(e.x - t.x - lx) + Math.abs(e.y - t.y - ly); if (d < bd) { bd = d; best = e; } });
      w.x = best.wx; w.y = best.wy; w.lastTown = tid;
      ui.face = best.wy > best.y ? 'down' : best.wy < best.y ? 'up' : best.wx < best.x ? 'left' : 'right';
      E.worldReveal(S, 3);
    }
    S.tw = null; save(); render();
  };
  ACTIONS.buyseal = function () { var r = E.buySeals(S, 3); if (r.error) { toast(r.error); return; } save(); render(); toast('Bought 3 Binding Seals.'); };
  ACTIONS.poi = function () {
    var mk = E.worldMark(S.world.x, S.world.y); if (!mk) return;
    var r = E.usePoi(S, mk); if (r.error) { toast(r.error); return; }
    save(); buzz(50);
    if (r.encounter) { render(); startBattleUi(E.startWild(S, r.encounter)); return; }
    render();
    if (r.kind === 'chest' && r.daily) { sfx('chest'); sysMsg('Treasure Chest', '+' + r.cr + ' CRYSTALS', (r.item ? '<div class="loot">' + itemRowHtml(r.item, false) + '</div>' : r.bagFull ? '<span class="muted small">Your bag was full, so the gear stayed behind.</span><br>' : '') + (r.extra ? 'Also inside: ' + r.extra + '.<br>' : '') + '<span class="muted small">Chests move to new spots and refill every day.</span>'); }
    else if (r.kind === 'chest') sfx('chest'), sysMsg('Hidden Chest', 'UNIQUE GEAR', '<i>' + esc(r.item.note || '') + '</i><div class="loot">' + itemRowHtml(r.item, false) + '</div><span class="muted small">There is only one of these. Equip it from Gear.</span>');
    else if (r.kind === 'lore') sysMsg('Lore Stone', 'MEMORY OF THE LAND', '<i>' + esc(r.text) + '</i><br><br>+' + r.xp + ' XP');
    else if (r.kind === 'shrine') sysMsg('Shrine', 'BLESSING', 'The old stone warms under your hand.<br><br><b class="gold">+1 ' + r.stat + '</b>');
    handleEvents(r.events || []); checkProgress();
  };
  // ---------- v7.8.2: fishing and places of interest ----------
  function fishSlug(n) { return String(n).toLowerCase().replace(/\u2019/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
  function fishLine() {
    var fi = E.fishInfo(S);
    return esc(fi.rodName) + ' \u00B7 Fresh fish ' + fi.fresh + '/9' + (fi.lucky ? ' \u00B7 Lucky today' : '') + (fi.meal ? ' \u00B7 Meal: ' + fi.meal.n + ' fights left' : '');
  }
  function outActHtml(mk) {
    var oi = E.outInfo(S, mk), b = function (act, arg, label, ico, dis) { return '<button class="btn mact" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + (dis ? ' disabled' : '') + '>' + PIC2(ico) + ' ' + label + '</button>'; };
    if (mk.kind === 'fish') return oi.can ? b('outuse', '', 'Cast a line \u00B7 \u03DF ' + E.FISH_CAST_COST, 'fish', S.player.energy < E.FISH_CAST_COST) : '';
    if (mk.kind === 'camp') return (oi.cook ? b('outuse', 'cook', 'Cook ' + Math.min(3, E.fishInfo(S).fresh) + ' fish', 'camp') : '') + (oi.rest ? b('outuse', 'rest', 'Rest by the fire', 'camp') : '');
    if (mk.kind === 'lookout') return b('outuse', '', oi.done ? 'Look out again' : 'Climb up', 'lookout');
    if (mk.kind === 'herbs') return oi.done ? '' : b('outuse', '', E.fishInfo(S).pole && !E.fishInfo(S).pole.willow && mk.region === 1 ? 'Cut a willow switch' : 'Pick herbs', 'herbs');
    if (mk.kind === 'ore') return oi.done ? '' : b('outuse', '', 'Chip the ore', 'ore');
    return '';
  }
  // the painted marker, small, as a button icon
  function PIC2(k) { return '<i class="pic" style="width:20px;height:20px;background-image:url(' + artUrl('world/m_' + k + '.webp') + '?v=' + WA_VER + ')"></i>'; }
  ACTIONS.outuse = function (how) {
    var mk = heroMark(); if (!mk || !mk.out) return;
    if (mk.kind === 'fish') return fishCastUi({ region: mk.region, spot: mk });
    var r = E.useOut(S, mk, how); if (r.error) { toast(r.error); return; }
    save(); buzz(40); render(); renderHeader();
    if (r.cooked) { sfx('coin'); sysMsg('Campfire', 'A HOT MEAL', 'You cook ' + r.cooked + ' fresh fish over the fire.<br><br><b class="gold">+' + r.pct + '% XP and crystals</b> from your next 8 wild fights.'); }
    else if (r.rest) { sfx('quest'); toast('You rest by the fire for a while. +1 Health Potion.'); }
    else if (r.kind === 'lookout') { sfx('quest'); if (r.first) sysMsg('Lookout', 'A LONG VIEW', 'From up here you can see far across ' + esc((E.worldRegionDef(mk.region) || {}).name || 'the land') + '. The fog around you clears.<br><br>+' + r.xp + ' XP'); else toast('You look out over the land again.'); }
    else if (r.willow) { sfx('coin'); toast('You cut a good willow switch for Netta.' + (r.potions ? ' You pick some herbs too (+' + r.potions + ' Potion).' : '')); }
    else if (r.kind === 'herbs') { sfx('coin'); toast('You pick herbs: +' + r.potions + ' Health Potion' + (r.potions > 1 ? 's' : '') + (r.tonics ? ', +' + r.tonics + ' Cleansing Tonic' : '') + '.'); }
    else if (r.kind === 'ore') { sfx('coin'); toast('You chip out +' + r.shards + ' Forge Shards' + (r.stone ? ' and +' + r.stone + ' Gate Stone' : '') + '.'); }
    handleEvents(r.events || []); checkProgress();
  };
  // one cast, with a short wait while the float bobs (no timing bar: the result is already decided)
  function fishCastUi(where) {
    var r = where.spot ? E.useOut(S, where.spot) : E.fishCast(S, where);
    if (r.error) { toast(r.error); return; }
    save(); renderHeader(); ui.fishBite = r.encounter || null; ui.fishWhere = where;
    var reg = E.worldRegionDef(where.region) || {}, o = openModal('<div class="panel catch"><div class="eyebrow">' + esc((reg.name || '').toUpperCase()) + ' \u00B7 FISHING</div>' +
      '<div class="catch-stage wait"><i class="cw"></i><i class="cfloat"></i></div><div class="small muted center">Waiting for a bite\u2026</div></div>', { cls: 'catch-m' });
    sfx('tap');
    setTimeout(function () {
      if (!o || !o.parentNode) return;
      var body = catchHtml(r, where);
      o.querySelector('.panel').innerHTML = body;
      bind(o);
      if (r.kind === 'fish') { sfx(r.rank === 'prized' ? 'levelup' : 'coin'); buzz(r.rank === 'prized' ? 160 : 60); }
      else if (r.kind === 'treasure') { sfx('chest'); buzz(80); }
      else if (r.kind === 'bite') { sfx('boss'); buzz(140); }
      ui.fishWhere = where;
    }, 1100);
  }
  function catchHtml(r, where) {
    var reg = E.worldRegionDef(where.region) || {}, h = '<div class="eyebrow">' + esc((reg.name || '').toUpperCase()) + ' \u00B7 FISHING</div>';
    var again = '<button class="btn gold" data-act="fishagain"' + (S.player.energy < E.FISH_CAST_COST ? ' disabled' : '') + '>Cast again \u00B7 \u03DF ' + E.FISH_CAST_COST + '</button>';
    var done = '<button class="btn ghost" data-act="fishdone">Done</button>';
    if (r.kind === 'bite') {
      return h + '<div class="catch-stage bite"><i class="cw"></i><i class="csplash"></i></div><div class="ct center">Something big is on the line!</div>' +
        '<div class="small muted center">A wild Mythos surfaces. Weaken it, then throw a seal if you want to keep it.</div><div class="btns"><button class="btn gold" data-act="fishbite">Reel it in</button></div>';
    }
    if (r.kind === 'fish') {
      var tag = r.rank === 'prized' ? '<span class="ctag prized">Prized</span>' : r.rank === 'uncommon' ? '<span class="ctag unc">Uncommon</span>' : '<span class="ctag">Common</span>';
      h += '<div class="catch-stage ' + r.rank + '"><i class="cw"></i><img class="cfish" src="' + artUrl('fish/' + fishSlug(r.name) + '.webp') + '" alt=""></div>' +
        '<div class="ct center">' + esc(r.name) + '</div><div class="small center">' + tag + ' ' + r.cm + ' cm' + (r.first ? ' \u00B7 <b class="gold">First catch!</b>' : r.best ? ' \u00B7 <b class="gold">New best!</b>' : '') + '</div>' +
        '<div class="catch-rw">+\u25C6 ' + r.cr + ' \u00B7 +' + r.xp + ' XP</div>' +
        '<div class="tiny muted center">' + (r.fresh ? 'Fresh fish ' + E.fishInfo(S).fresh + '/9. Cook them at a campfire for a meal that helps your next fights.' : 'Your basket is full (9). Cook some at a campfire.') + '</div>';
    } else if (r.kind === 'treasure') {
      h += '<div class="catch-stage treasure"><i class="cw"></i><img class="cchest" src="' + artUrl('fish/_chest.webp') + '" alt=""></div><div class="ct center">Treasure!</div>' +
        '<div class="small center">You pull up ' + esc(r.what) + '.</div>' + (r.item ? '<div class="loot">' + itemRowHtml(r.item, false) + '</div>' : '') + (r.cr ? '<div class="catch-rw">+\u25C6 ' + r.cr + '</div>' : '');
    } else {
      h += '<div class="catch-stage junk"><i class="cw"></i></div><div class="ct center">Not quite a fish</div><div class="small center">You reel in ' + esc(r.what) + ' and sell the scrap for \u25C6 ' + r.cr + '.</div>';
    }
    return h + '<div class="btns">' + again + done + '</div><div class="center catch-log"><button class="btn small ghost" data-act="fishlog">Fish log</button></div>';
  }
  ACTIONS.fishagain = function () {
    var w = ui.fishWhere; closeModal(); render();
    if (!w) return;
    if (w.spot) { var mk = heroMark(); if (!mk || mk.id !== w.spot.id) return; }
    fishCastUi(w);
  };
  ACTIONS.fishdone = function () { closeModal(); render(); handleEvents([]); checkProgress(); };
  ACTIONS.fishbite = function () {
    var w = ui.fishWhere; closeModal();
    var mk = w && w.spot ? w.spot : null, enc = ui.fishBite; ui.fishBite = null;
    if (!enc) return render();
    render(); startBattleUi(E.startWild(S, enc));
  };
  ACTIONS.fishlog = function () {
    var fi = E.fishInfo(S), byR = {};
    fi.log.forEach(function (f) { (byR[f.region] = byR[f.region] || []).push(f); });
    var h = '<div class="panel fishlog"><div class="ptitle">Fish log<small>' + fi.kinds + ' of ' + fi.total + ' kinds \u00B7 ' + fi.n + ' caught</small></div>' +
      '<div class="small muted">' + (fi.rod ? 'Your rod: <b>' + esc(fi.rodName) + '</b>.' + (fi.next ? ' Next: ' + esc(fi.next.name) + ' from ' + esc(fi.next.who) + '.' : ' The best rod there is.') : 'No rod yet. Netta Brine in Veyl Harbor can help you make one.') + '</div>';
    Object.keys(byR).forEach(function (rid) {
      var rg = E.worldRegionDef(+rid) || {};
      h += '<div class="eyebrow" style="margin-top:8px">' + esc((rg.name || '').toUpperCase()) + '</div><div class="fl-grid">';
      byR[rid].forEach(function (f) {
        h += '<div class="fl-c' + (f.n ? '' : ' unk') + (f.rank === 'prized' ? ' pz' : '') + '"><img src="' + artUrl('fish/' + fishSlug(f.name) + '.webp') + '" alt=""><b>' + (f.n ? esc(f.name) : '???') + '</b><small>' + (f.n ? f.n + ' caught \u00B7 best ' + f.best + ' cm' : f.rank === 'prized' ? 'Prized' : f.rank === 'uncommon' ? 'Uncommon' : 'Common') + '</small></div>';
      });
      h += '</div>';
    });
    h += '<div class="btns" style="margin-top:10px"><button class="btn block" data-x="close">Close</button></div></div>';
    var o = openModal(h, { cls: 'fishlog-m' }); if (o) { bind(o); var c = o.querySelector('[data-x=close]'); if (c) c.onclick = function () { closeModal(o); }; }
  };
  // the anglers: Netta makes your first pole, the masters in Saltmere, Port Cindral and Whaleroad upgrade it
  function anglerHtml(town, id) {
    var a = E.anglerInfo ? E.anglerInfo(S, town, id) : null; if (!a) return '';
    var arg = town + '/' + id, h = '<div class="errand' + (a.ready ? ' ready' : '') + '"><div class="eyebrow">' + (a.rodTier === 1 ? 'MAKE YOUR OWN POLE' : 'MASTER ANGLER') + '</div><div class="small">' + esc(a.text) + '</div>';
    if (a.rodTier === 1 && a.state === 'active') {
      h += '<div class="tiny ' + (a.willow ? 'green' : 'muted') + '">' + (a.willow ? '\u2713' : '\u25B8') + ' Willow switch from the herb patch in Burrow Meadows' + (a.willow ? '' : ' (' + herbWhere() + ')') + '</div>' +
        '<div class="tiny ' + (a.wins >= 3 ? 'green' : 'muted') + '">' + (a.wins >= 3 ? '\u2713' : '\u25B8') + ' Hook bone: win wild fights (' + a.wins + '/3)</div>';
    }
    if (a.rodTier > 1 && a.state === 'offer') {
      h += '<div class="tiny ' + (a.has.catches >= a.need.catches ? 'green' : 'muted') + '">Fish caught: ' + Math.min(a.has.catches, a.need.catches) + '/' + a.need.catches + '</div>' +
        (a.need.rank ? '<div class="tiny ' + (a.has.rank > 0 ? 'green' : 'muted') + '">' + (a.need.rank === 'prized' ? 'A prized catch' : 'An uncommon catch or better') + (a.has.rank > 0 ? ' \u2713' : '') + '</div>' : '') +
        '<div class="tiny ' + (a.has.cr >= a.need.cr ? 'green' : 'muted') + '">Parts: \u25C6 ' + a.need.cr.toLocaleString() + '</div>';
    }
    if (a.state === 'offer' && a.rodTier === 1) h += '<div class="btns"><button class="btn small gold" data-act="angler" data-arg="' + arg + '">I\u2019ll do it</button></div>';
    else if (a.ready) h += '<div class="btns"><button class="btn small gold" data-act="angler" data-arg="' + arg + '">' + (a.rodTier === 1 ? 'Make the pole' : 'Upgrade to ' + esc(a.rod.name) + ' \u00B7 \u25C6 ' + a.need.cr.toLocaleString()) + '</button></div>';
    return h + '</div>';
  }
  function herbWhere() {
    var o = (E.outsPlace() || []).filter(function (x) { return x.kind === 'herbs' && x.region === 1; })[0], t = E.worldTownById ? E.worldTownById('veyl') : null;
    if (!o || !t) return 'marked on your map';
    var dx = o.x - (t.x + t.w / 2), dy = o.y - (t.y + t.h / 2), ns = dy < -6 ? 'north' : dy > 6 ? 'south' : '', ew = dx < -6 ? 'west' : dx > 6 ? 'east' : '';
    return (ns && ew ? ns + '-' + ew : ns || ew || 'just outside') + (ns || ew ? ' of Veyl Harbor' : ' Veyl Harbor') + ', marked on your map';
  }
  ACTIONS.angler = function (arg) {
    var d = String(arg).split('/'), a = E.anglerInfo(S, d[0], d[1]); if (!a) return;
    var go = function () {
      var r = E.anglerAct(S, d[0], d[1]); if (r.error) { toast(r.error); return; }
      save(); closeModal(); render(); renderHeader();
      if (r.started) { sfx('quest'); toast('Netta needs a willow switch and three wins\u2019 worth of hook bone. The herb patch is on your map.'); }
      else if (r.rod) { sfx('levelup'); sysMsg('[ ' + (a.rodTier === 1 ? 'Your first pole' : 'Rod upgraded') + ' ]', r.rod.name.toUpperCase(), a.rodTier === 1 ? 'Netta shows you the knot twice, then makes you tie it yourself. Your Willow Pole is ready.<br><br>Fish at the shore spots on the map and from harbor piers. Higher regions hide better treasure.' : 'Better rods bring fewer junk catches, more treasure and more uncommon and prized fish.'); }
    };
    if (a.rodTier > 1 && a.ready) confirmBox('Upgrade to the ' + a.rod.name + ' for ' + a.need.cr.toLocaleString() + ' crystals?', 'Upgrade', go, false);
    else go();
  };
  // in towns: each town's centrepiece, and the harbor piers
  function centreModal(tid) {
    var ci = E.townCentre(S, tid); if (!ci) return;
    var o = openModal('<div class="panel"><div class="eyebrow">' + esc(((E.TOWNS && E.TOWNS[tid]) || {}).name || '').toUpperCase() + '</div><div class="ct">' + esc(ci.name) + '</div>' +
      '<div class="small muted">' + (ci.done ? 'You have been here today. Come back tomorrow.' : 'Once a day: ' + esc(ci.desc)) + '</div>' +
      '<div class="btns" style="margin-top:10px">' + (ci.done ? '' : '<button class="btn gold" data-act="centreuse" data-arg="' + tid + '">' + esc(ci.verb) + '</button>') + '<button class="btn ghost" data-act="mclose">Close</button></div></div>');
    bind(o);
  }
  ACTIONS.centreuse = function (tid) {
    var r = E.townCentreUse(S, tid); if (r.error) { toast(r.error); return; }
    save(); closeModal(); renderHeader(); sfx('quest');
    sysMsg('[ ' + r.name + ' ]', '', esc(r.line) + '<br><br><b class="gold">' + esc(r.got) + '</b>');
    handleEvents(r.events || []); checkProgress();
  };
  ACTIONS.field = function (id) {
    if (id === 'skyride') { ACTIONS.maphome(); return; }
    var r = E.useField(S, id); if (r.error) { toast(r.error); return; }
    save(); render();
    if (id === 'sense' && r.chest) { var w0 = E.worldEnsure(S), dx = r.chest.x - w0.x, dy = r.chest.y - w0.y; toast('Treasure Sense: a chest lies ' + r.chest.dist + ' steps away, to the ' + (Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'north' : 'south') : (dx < 0 ? 'west' : 'east')) + '. It now shows on your map.'); sfx('gate'); }
    else if (id === 'spring') toast('Healing Spring: you are back to full strength.');
    else toast(r.name + (id === 'ward' ? ': no wild fights for 40 steps.' : ': wild Mythos are drawn to you for 12 steps.'));
  };

  // ---------- v3.5: visitors ----------
  function visitorWaiting() { var vi = E.visitorInfo(S); return !!(vi && !vi.st.done && (!vi.st.met || vi.ready)); }
  ACTIONS.visitor = function () {
    var vi = E.visitorInfo(S); if (!vi) { toast('They have moved on.'); render(); return; }
    if (!vi.st.met) { vi.st.met = true; save(); playScene(vi.v.id, vi.v.scene, function () { render(); visitorModal(); }); return; }
    visitorModal();
  };
  function visitorModal() {
    var vi = E.visitorInfo(S); if (!vi) return;
    var v = vi.v, st = vi.st, L = E._i.plv(S), body = '', btn = '';
    var head = '<div class="npc-head"><img class="npc-face" src="' + npcFaceUrl(v.id) + '" width="64" height="64" alt=""><div><div class="ct">' + esc(v.name) + '</div><div class="muted small">' + esc(v.title) + ' \u00B7 leaves in ' + fmtLeftShort(vi.left) + '</div></div></div>';
    body = '<p class="talk">' + esc(v.greet) + '</p>';
    if (v.kind === 'shop') {
      body += '<div class="deals">' + st.deals.map(function (dl, i) {
        var label = dl.k === 'potions' ? dl.n + ' potions' : dl.k === 'tonics' ? dl.n + ' Cleansing Tonics' : esc(dl.item.name);
        return '<div class="sq row deal">' + (dl.k === 'item' ? '<div style="flex:1">' + itemRowHtml(dl.item, false) + '</div>' : '<div style="flex:1"><b>' + label + '</b><div class="muted small">Cheaper than the harbor shop</div></div>') +
          '<button class="btn small' + (dl.bought ? ' ghost' : '') + '" data-deal="' + i + '"' + (dl.bought || S.player.crystals < dl.price ? ' disabled' : '') + '>' + (dl.bought ? 'Sold' : '\u25C6 ' + dl.price) + '</button></div>';
      }).join('') + '</div><div class="muted small center">You have \u25C6 ' + S.player.crystals + '</div>';
    } else if (v.kind === 'duel') {
      body += st.done ? '<p class="muted small center">You beat Garrick today. He tips his head when you pass.</p>' : '<div class="sq"><b>One duel, no energy needed</b><div class="muted small">Garrick fights at about Lv ' + E.showLv(L + 2) + '. Win for an Epic item, crystals and XP. Lose and he will wait for a rematch until he leaves.</div></div>';
      if (!st.done) btn = '<button class="btn block" data-x="duel">Draw your weapon</button>';
    } else if (v.kind === 'fortune') {
      if (st.done) { var F = E.FORTUNES[st.cards[st.pick]]; body += '<p class="muted small center">You drew ' + esc(F.name) + ' today.</p>'; }
      else body += '<div class="cards3">' + [0, 1, 2].map(function (i) { return '<button class="fcard" data-card="' + i + '"><span>?</span></button>'; }).join('') + '</div><p class="muted small center">Pick one card.</p>';
    } else if (v.kind === 'errand') {
      body += st.done ? '<p class="muted small center">Pip made it home. Their ma sent a thank you.</p>' : '<div class="sq"><div class="row"><b>Finish ' + st.need + ' of your daily quests today</b><span class="spacer"></span><span class="small">' + vi.have + ' / ' + st.need + '</span></div><div class="bar sp"><i style="width:' + (vi.have / st.need * 100) + '%"></i></div><div class="muted small" style="margin-top:6px">Reward: \u25C6 ' + (40 + L * 5) + ' \u00B7 +' + (40 + L * 5) + ' XP \u00B7 1 potion</div></div>';
      if (vi.ready) btn = '<button class="btn block gold" data-x="errand">Walk Pip home</button>';
    }
    var o = openModal('<div class="panel npcm" style="--gc:' + v.color + '">' + head + body + '<div class="btns" style="margin-top:10px">' + btn + '<button class="btn ghost" data-x="close">Close</button></div></div>', { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); };
    o.querySelectorAll('[data-deal]').forEach(function (bt) { bt.onclick = function () {
      var r = E.visitorBuy(S, +bt.getAttribute('data-deal')); if (r.error) { toast(r.error); return; }
      save(); closeModal(o); render(); toast('Bought from Vessa.'); visitorModal();
    }; });
    o.querySelectorAll('[data-card]').forEach(function (bt) { bt.onclick = function () {
      var r = E.visitorFortune(S, +bt.getAttribute('data-card')); if (!r) return;
      save(); closeModal(o); render(); buzz(40);
      sysMsg('Madame Oriel', r.card.toUpperCase(), '<i>' + esc(r.text) + '</i><br><br>' + [r.cr ? '\u25C6 +' + r.cr : '', r.xp ? '+' + r.xp + ' XP' : '', r.shards ? '\u2B22 +' + r.shards : '', r.potions ? '+' + r.potions + ' potions' : '', r.tonics ? '+' + r.tonics + ' tonic' : ''].filter(Boolean).join(' \u00B7 ') +
        (r.item ? '<div class="loot">' + itemRowHtml(r.item, false) + '</div>' : ''));
      handleEvents(r.events || []); checkProgress();
    }; });
    var du = o.querySelector('[data-x=duel]'); if (du) du.onclick = function () { closeModal(o); startBattleUi(E.startVisitorDuel(S)); };
    var er = o.querySelector('[data-x=errand]'); if (er) er.onclick = function () {
      var r = E.visitorErrand(S); if (!r) return; save(); closeModal(o); render(); buzz(40);
      sysMsg('Pip', 'PROMISE KEPT', '<i>"You really do keep your word!"</i><br><br>\u25C6 +' + r.cr + ' \u00B7 +' + r.xp + ' XP \u00B7 +1 potion');
      handleEvents(r.events || []); checkProgress();
    };
  }

  // ---------- SPIRITS ----------
  ACTIONS.spview = function (v) { ui.spview = v; render(); $('#main').scrollTop = 0; };
  VIEWS.spirits = function () {
    var sv = ui.spview || 'mine', owned = E.ALLIES.filter(function (a) { return S.allies[a.id]; }).length;
    var known = E.ALLIES.filter(function (a) { return !a.secret || S.allies[a.id]; }).length;
    var h = '<div class="view-title">Mythos <span class="muted small">' + owned + ' / ' + known + '</span></div>' +
      segBar('spview', sv, [['mine', 'My Mythos', 'spark-spirit'], ['codex', 'Codex', 'open-book']]);
    if (sv === 'codex') h += codexView();
    else h += mySpiritsView();
    return h;
  }
  function mySpiritsView() {
    var p = S.player, d = E.derived(S), bl = E.bondPlaysLeft(S);
    var mine = E.ALLIES.filter(function (a) { return S.allies[a.id]; }).sort(function (x, y) { return (S.allies[y.id].lvl - S.allies[x.id].lvl) || (y.unlock - x.unlock); });
    var h = '<div class="infobar"><span class="gold">\u25C6 ' + p.crystals + '</span><span class="spacer"></span><span class="pink">\u2665 ' + bl + '/' + E.BOND_PLAYS + ' bonds today</span>' + (d.freeCall ? '<span class="green">\u00B7 Kindred Call ' + d.freeCall + '</span>' : '') + '</div>';
    if (!mine.length) return h + '<div class="card center"><p>No Mythos yet.</p><p class="muted small">Catch one on the world map (Hunt, Map).</p></div>';
    h += partyPanel();
    h += '<div class="sl muted" style="margin:4px 2px 8px">All Mythos \u00B7 tap one to see its lore, or to add it to your party</div><div class="spgrid">';
    mine.forEach(function (a) {
      var own = E.ensureAlly(S.allies[a.id]), F = E.allyForm(a.id, own.lvl), need = E.allyXpNeeded(own.lvl), maxed = own.lvl >= E.MAX_ALLY_LVL;
      h += '<div class="spcard r-' + a.rarity + '" data-act="spirit" data-arg="' + a.id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(a.id, F.idx), 86) +
        '<div class="spn">' + esc(F.name) + '</div><div class="spm">' + elBadge(a.el) + ' Lv ' + own.lvl + ((own.bond || 0) ? ' <span class="pink">\u2665' + own.bond + '</span>' : '') + '</div>' +
        '<div class="bar sp"><i style="width:' + (maxed ? 100 : own.xp / need * 100) + '%"></i></div></div>';
    });
    return h + '</div>';
  }
  // ---------- v3.1: party ----------
  function partyPanel() {
    var P = E.ensureParty(S), n = E.partySlots(S), h = '<div class="panel party"><div class="ptitle">Party<small>The first two start every battle. The rest wait on the bench and step in when one falls. Only party Mythos can fight.</small></div><div class="party-row">';
    for (var i = 0; i < E.PARTY_UNLOCK.length; i++) {
      var id = P.ids[i];
      if (i >= n) h += '<div class="pslot locked">' + GI('padlock', '#7f8aa8', 22) + '<span>Lv ' + E.showLv(E.PARTY_UNLOCK[i]) + '</span></div>';
      else if (id) {
        var a = E.allyDef(id), own = E.ensureAlly(S.allies[id]), F = E.allyForm(id, own.lvl);
        h += '<div class="pslot" data-act="pslot" data-arg="' + i + '" style="--gc:' + a.color + '">' + artImg(spiritArt(id, F.idx), 54) + '<span>' + esc(F.name) + '</span><small>Lv ' + own.lvl + (S.starter === id ? ' \u2605' : '') + '</small></div>';
      } else h += '<div class="pslot empty" data-act="pslot" data-arg="' + i + '"><b>+</b><span>Empty</span></div>';
    }
    h += '</div>';
    var nx = E.nextPartyUnlock(S);
    h += '<div class="muted small">' + (nx ? 'Next slot opens at Lv ' + nx + '.' : 'All 5 slots open.') + ' Tap a slot to change it.</div></div>';
    return h;
  }
  ACTIONS.pslot = function (i, after) {
    i = +i; if (typeof after !== 'function') after = null; var P = E.ensureParty(S), cur = P.ids[i];
    var mine = E.ALLIES.filter(function (a) { return S.allies[a.id]; }).sort(function (x, y) { return S.allies[y.id].lvl - S.allies[x.id].lvl; });
    var h = '<div class="panel"><div class="ptitle">Party Slot ' + (i + 1) + '<small>Pick a Mythos for this slot</small></div><div class="spgrid">';
    mine.forEach(function (a) {
      var own = E.ensureAlly(S.allies[a.id]), F = E.allyForm(a.id, own.lvl), inP = P.ids.indexOf(a.id);
      h += '<div class="spcard r-' + a.rarity + (a.id === cur ? ' sel' : '') + '" data-pp="' + a.id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(a.id, F.idx), 64) +
        '<div class="spn">' + esc(F.name) + '</div><div class="spm">' + elBadge(a.el) + ' Lv ' + own.lvl + (inP >= 0 ? ' \u00B7 slot ' + (inP + 1) : '') + '</div></div>';
    });
    h += '</div><div class="btns">' + (cur && P.ids.length > 1 ? '<button class="btn ghost" data-x="clear">Empty this slot</button>' : '') + '<button class="btn ghost" data-x="close">Close</button></div></div>';
    var o = openModal(h, { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); if (after) after(cur); };
    var cl = o.querySelector('[data-x=clear]'); if (cl) cl.onclick = function () { var r = E.setPartySlot(S, i, null); if (!r.ok) return toast(r.why); save(); closeModal(o); render(); if (after) after(null); };
    Array.prototype.forEach.call(o.querySelectorAll('[data-pp]'), function (el) {
      el.onclick = function () { var r = E.setPartySlot(S, i, el.getAttribute('data-pp')); if (!r.ok) return toast(r.why); save(); closeModal(o); render(); toast('Party updated'); if (after) after(el.getAttribute('data-pp')); };
    });
  };
  function partyToggle(id) {
    var P = E.ensureParty(S), at = P.ids.indexOf(id), n = E.partySlots(S);
    if (at >= 0) { var r = E.setPartySlot(S, at, null); if (!r.ok) return toast(r.why); toast('Left the party'); }
    else if (P.ids.length < n) { E.setPartySlot(S, P.ids.length, id); toast('Joined the party'); }
    else { ACTIONS.pslot(n - 1); return; }
    save(); render();
  }
  // v4.8: habitat preview. The map of the spirit's land, with the regions where it lives highlighted and circled,
  // and its favourite ground (water, rocks, forest) lit up brighter.
  var zoneBoxCache = null, zoneBoxGen = -1;
  function zoneBoxes() {
    if (zoneBoxCache && zoneBoxGen === E.WORLD.gen) return zoneBoxCache; zoneBoxGen = E.WORLD.gen;
    var W = E.WORLD, out = {};
    for (var y = 0; y < W.rows; y += 2) { var row = W.reg[y]; for (var x = 0; x < W.cols; x += 2) { var z = row.charCodeAt(x) - 65, b = out[z]; if (!b) out[z] = { x0: x, y0: y, x1: x, y1: y }; else { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; } } }
    return (zoneBoxCache = out);
  }
  function areaCountOf(zid) { if (!E.areaCounts) return null; var hit = null; E.areaCounts(S).some(function (R) { return R.zones.some(function (z) { if (z.zid === zid) { hit = z; return true; } return false; }); }); return hit; }
  function habitatModal(id) {
    var a = E.allyDef(id), hb = E.spiritHabitat(id); if (!hb) return;
    var body = '';
    if (hb.raid) body = '<p class="small">' + esc(a.name.split(',')[0]) + ' is a zodiac Mythos. It never walks the land: it comes down as a raid boss every few days. Beat it in a raid for a chance to catch it.</p>';
    else if (hb.secret) body = '<p class="small">Some Mythos do not want to be found.</p>';
    else {
      // v7.0: the world map, with the places it lives circled
      var W = E.WORLD, url = worldPicture(), zb = zoneBoxes(), circles = '';
      var zs = hb.legendHunt ? [] : (hb.zones || []);
      zs.forEach(function (z) { var b = zb[z.zid]; if (!b) return; circles += '<ellipse cx="' + (b.x0 + b.x1) / 2 + '" cy="' + (b.y0 + b.y1) / 2 + '" rx="' + ((b.x1 - b.x0) / 2 + 6) + '" ry="' + ((b.y1 - b.y0) / 2 + 6) + '" fill="#ffd36a" fill-opacity=".12" stroke="#ffd36a" stroke-width="3" stroke-dasharray="8 5"/>'; });
      if (hb.legendHunt && hb.lair) circles += '<circle cx="' + hb.lair.x + '" cy="' + hb.lair.y + '" r="14" fill="none" stroke="#ffd36a" stroke-width="4" stroke-dasharray="6 4"/>';
      var w = S.world, here = w ? '<circle cx="' + (w.x + 0.5) + '" cy="' + (w.y + 0.5) + '" r="6" fill="#ff5a8a" stroke="#fff" stroke-width="2"/>' : '';
      body = '<div class="hab-map wm-box"><svg class="wm-svg" viewBox="0 0 ' + W.cols + ' ' + W.rows + '" preserveAspectRatio="xMidYMid meet">' + (url ? '<image href="' + url + '" x="0" y="0" width="' + W.cols + '" height="' + W.rows + '" style="image-rendering:pixelated"/>' : '') + circles + here + '</svg></div>' +
        (zs.length ? '<div class="small" style="margin-top:8px"><b>Lives in:</b> ' + zs.map(function (z) { var zc = areaCountOf(z.zid); return esc(cap1(z.name)) + ' <span class="muted">(' + esc(z.region) + ', Lv ' + E.showLv(z.lvl[0]) + '\u2013' + E.showLv(z.lvl[1]) + ')</span>' + (zc ? ' ' + caughtTag(zc.caught, zc.total) : ''); }).join(', ') + '</div>' : '') +
        (hb.prefer ? '<div class="small muted" style="margin-top:4px">Look ' + ({ water: 'by the water', rocks: 'up in the rocks', forest: 'near the trees' })[hb.prefer] + ', in tall grass.</div>' : '') +
        (hb.land && E.landOpen && !E.landOpen(S, hb.land) ? '<div class="small red" style="margin-top:4px">' + esc(hb.landName) + ' is still locked.</div>' : '') +
        (hb.legendHunt ? '<div class="small gold" style="margin-top:4px">A legend. Its lair is circled. Track it down in Hunt \u203A Legends.</div>' : '') +
        (hb.minLvl > 1 ? '<div class="small muted">Shows up from Lv ' + E.showLv(hb.minLvl) + '.</div>' : '');
    }
    var o = openModal('<div class="panel"><div class="ptitle">Habitat<small>' + esc(a.name) + '</small></div>' + body + '<div class="btns" style="margin-top:10px"><button class="btn block ghost" data-act="mclose">Close</button></div></div>', { top: true });
    bind(o);
  }
  var ZODIAC_THREAD = 'It is one of the Twelve who kept the seam of the sky shut while the land slept. When the sky split it fell with the first rain of stars, and it has been testing Binders ever since, looking for a hand steady enough to hold a lantern.';
  function loreOf(id) {
    var L = (window.SPIRIT_LORE || {})[id] || (E.EXTRA_LORE || {})[id] || {}, d = E.allyDef(id);
    // v7.1: every legend's lore ends on the same thread
    if (d && d.legend && E.LEGEND_THREAD && L.lore && L.lore.indexOf(E.LEGEND_THREAD) < 0) { var c = {}; for (var k in L) c[k] = L[k]; c.lore = L.lore + ' ' + E.LEGEND_THREAD; return c; }
    // v7.6: the zodiac Twelve share a thread of their own, tied to the night the sky split
    if (d && d.mythic && L.lore && L.lore.indexOf(ZODIAC_THREAD) < 0) { var cz = {}; for (var kz in L) cz[kz] = L[kz]; cz.lore = L.lore + ' ' + ZODIAC_THREAD; return cz; }
    return L;
  }
  window.finalBossArt = function () { return spiritArt('vaelthys', 1); };
  window.finalAreaName = function () { return 'The Drowned Cathedral'; };
  ACTIONS.heartgo = function () {
    confirmBox('The light under the water is waiting. Step down into it? This costs \u03DF 30.', 'Step into the light', function () {
      var r = E.startHeart(S); if (r.error) return toast(r.error);
      save(); sfx('gate'); buzz([60, 60, 160]); S.tw = null; render(); openDungeon();
    });
  };

  // ---------- v5.1: evolution routes, level caps and rebirth ----------
  // v5.1: every form a Mythos can take, and whether you have discovered it yet
  function allForms(id) {
    var d = E.allyDef(id), R = (window.BRANCHES && window.BRANCHES.ROUTES[id]) || null;
    var out = [E.formOf(id, 0, 'a'), E.formOf(id, 1, 'a'), E.formOf(id, 2, 'a')];
    if (R && !d.legend && !d.mythic) out.push(E.formOf(id, 1, 'b'), E.formOf(id, 2, 'b'), E.formOf(id, 2, 'c'));
    var W8 = window.BRANCHES || {};
    if (!d.legend && !d.mythic && W8.CROSS && W8.CROSS[id]) out.push(E.formOf(id, 2, 'x'));
    if (!d.legend && !d.mythic && W8.CONV_OF && W8.CONV_OF[id]) out.push(E.formOf(id, 2, 'v'));
    if (W8.ULT && W8.ULT[id]) out.push(E.formOf(id, 3, 'u'));
    var sk = {}; return out.filter(function (F) { var k = F && (F.key || F.name); if (!k || sk[k]) return false; sk[k] = 1; return true; });
  }
  function formSeen(id, a, F) {
    if (F.idx === 0) return true;
    if (!a) return false;
    E.ensureAlly(a);
    var cur = E.allyFormA(id, a);
    if (a.seen[F.key] || F.key === cur.key) return true;
    if (F.route === 'a' && F.idx === 1) return (a.stage | 0) >= 1 && cur.route !== 'b' || (a.stage | 0) >= 2 && a.route[1] !== 'b';
    return false;
  }
  // v6.0: every chapter grows with the world lore (where it lives, what people say, and what it carries from the form before)
  function prevFormName(id, F) {
    if (!F || !(F.idx > 0)) return '';
    var r = F.route === 'b' && F.idx === 2 ? 'b' : F.route === 'u' ? 'a' : 'a', pi = F.route === 'u' ? 2 : F.idx - 1;
    try { var P = E.formOf(id, pi, r); return P && P.name ? P.name : ''; } catch (e) { return ''; }
  }
  function formLore(id, F) {
    var t0 = formLore0(id, F);
    return window.WORLD_LORE ? window.WORLD_LORE.form(id, F, t0, prevFormName(id, F)) : t0;
  }
  function taleOf(id) { var L = loreOf(id), a = E.allyDef(id); return window.WORLD_LORE ? window.WORLD_LORE.tale(id, L.lore || (a && a.desc) || '') : (L.lore || ''); }
  function formLore0(id, F) {
    var L = loreOf(id);
    if (F.route === 'a' || F.idx === 0) return (L.forms || [])[F.idx] || F.desc || '';
    var B9 = window.BRANCHES, d9 = E.allyDef(id);
    if (B9 && B9.loreWeb && /^[xvu]$/.test(F.route)) {
      var od = F.cross ? E.allyDef(F.cross) : null;
      return B9.loreWeb(id, F.route, { prev: E.formOf(id, F.route === 'u' ? 2 : 1, 'a').name, other: od ? od.name : '', name: F.name, cid: F.conv, base: d9.name, el: d9.el });
    }
    var B = window.BRANCHES, d = E.allyDef(id), which = F.idx === 1 ? 'b1' : F.route === 'b' ? 'b2' : 'c2';
    if ((window.BRANCH_LORE || {})[F.key]) return window.BRANCH_LORE[F.key];
    if (B && B.loreFor && B.ROUTES[id]) {
      var c = B.ROUTES[id][which].cond, w = c && c.t === 'with' ? E.allyDef(c.id) : null;
      var prev = which === 'b2' ? E.formOf(id, 1, 'b').name : d.name;
      return B.loreFor(id, which, { base: which === 'c2' ? E.formOf(id, 1, 'a').name : d.name, prev: prev, el: d.el, withName: w && w.name });
    }
    return F.desc || '';
  }
  function routeTree(id, own) {
    // v5.3.1: one tidy web; each form appears once, rows wrap to fit the screen
    var d = E.allyDef(id), W = window.BRANCHES || {}, R = (W.ROUTES && W.ROUTES[id]) || null, a = own ? E.ensureAlly(own) : null;
    var cur = a ? E.allyFormA(id, a) : null, shown = {}, A = '<div class="evo-arrow">\u25B6</div>';
    function seenF(F) { return formSeen(id, a, F); }
    function step(F, lbl, hint) {
      if (!F || shown[F.key || F.name]) return ''; shown[F.key || F.name] = 1;
      var seen = seenF(F), name = seen ? F.name : '???';
      return '<div class="evo-step' + (cur && F.key === cur.key ? ' cur' : seen ? '' : ' dim') + '">' + (seen ? auraArt(id, F, 56) : artImg(spiritArt(id, F.art), 56)) + '<div class="small">' + esc(name) + '</div><div class="muted tiny">' + esc(lbl) + '</div>' + (hint && !seen ? '<div class="tiny gold">' + esc(hint) + '</div>' : '') + '</div>';
    }
    function row(title, inner, cls) { return inner ? '<div class="evo-route' + (cls ? ' ' + cls : '') + '"><div class="tiny muted">' + title + '</div><div class="evo-row">' + inner + '</div></div>' : ''; }
    var lv1 = 'Lv ' + E.EVOLVE_AT[1], lv2 = 'Lv ' + E.EVOLVE_AT[2], F1 = E.formOf(id, 1, 'a'), side = !d.legend && !d.mythic;
    var h = row('Main route', step(E.formOf(id, 0, 'a'), 'Base') + A + step(F1, lv1) + A + step(E.formOf(id, 2, 'a'), lv2));
    var f1n = seenF(F1) ? esc(F1.name) : 'its second form', more = '';
    if (R && side && R.c2) more += step(E.formOf(id, 2, 'c'), 'Third route', condText(R.c2.cond));
    if (side && W.CROSS && W.CROSS[id]) more += step(E.formOf(id, 2, 'x'), 'Cross route', condText(W.CROSS[id].cond));
    if (side && W.CONV_OF && W.CONV_OF[id]) more += step(E.formOf(id, 2, 'v'), 'Shared form', condText(W.CONV[W.CONV_OF[id]].cond));
    h += row('Other final forms from ' + f1n + ' (' + lv2 + ')', more);
    if (R && side && R.b1) h += row('Second route, from the base form', step(E.formOf(id, 1, 'b'), lv1, condText(R.b1.cond)) + A + step(E.formOf(id, 2, 'b'), lv2));
    if (W.ULT && W.ULT[id]) h += row('Ultimate form, from any final form', step(E.formOf(id, 3, 'u'), 'Lv ' + E.ULT_AT, condText(W.ULT[id].cond)), 'ult');
    return h;
  }
  function condText(c) {
    if (!c || c.t === 'none') return '';
    if (c.t === 'el') return 'Needs a ' + E.ELEMENTS[c.el].name + ' Mythos in your party';
    if (c.t === 'with') { var w = E.allyDef(c.id); return 'Needs ' + (w ? w.name : c.id) + ' in your party'; }
    if (c.t === 'stat') return 'Needs your ' + c.k + ' at ' + c.n;
    if (c.t === 'bond') return 'Needs bond ' + c.n;
    return '';
  }
  function evoInfo(id, own) {
    var o = E.evolveOptions(S, id); if (!o) return '';
    var cap = E.LVL_CAP[own.stage | 0] || E.MAX_ALLY_LVL, bank = own.bank || 0;
    var h = '<div class="sl">Level cap for this form: Lv ' + cap + (own.lvl >= cap && cap < E.MAX_ALLY_LVL ? ' \u00B7 <span class="gold">reached, ' + bank + ' XP saved</span>' : '') + '</div>';
    if (o.max) h += '<div class="sl gold">Final form' + (own.lvl >= E.MAX_ALLY_LVL ? ' \u00B7 fully grown. A rebirth now keeps +' + E.rebirthGain(own) + '% strength.' : '') + '</div>';
    else if (o.lvlOk) h += '<div class="sl gold">Ready to evolve. ' + o.options.filter(function (x) { return x.ok; }).length + ' of ' + o.options.length + ' forms open.</div>';
    else h += '<div class="sl evo-next">Can evolve from Lv ' + o.need + '</div>';
    if (own.legacy) h += '<div class="sl pink">Reborn ' + (own.rebirths || 1) + 'x \u00B7 +' + own.legacy + '% strength kept</div>';
    return h;
  }
  function evoModal(id) {
    var a = S.allies[id]; if (!a) return;
    var o = E.evolveOptions(S, id); if (!o || o.max) return toast('Already in its final form.');
    if (!o.lvlOk) return toast('It can evolve at Lv ' + o.need + '.');
    var F = E.allyFormA(id, a);
    var h = '<div class="panel"><div class="ptitle">Evolve ' + esc(a.nick || F.name) + '<small>Pick a form, or keep its current form for now.</small></div>' + o.options.map(function (x) {
      return '<div class="row evo-opt' + (x.ok ? '' : ' locked') + '">' + artImg(spiritArt(id, x.art), 64) + '<div style="flex:1;min-width:0"><b>' + esc(x.name) + '</b>' + (x.main ? ' <span class="tiny muted">main route</span>' : '') + (x.seen ? ' <span class="tiny green">reached before</span>' : '') +
        '<div class="small muted">' + esc(x.desc) + '</div>' + (x.ok ? '' : '<div class="small gold">Needs: ' + esc(x.why) + '</div>') + '</div><button class="btn small' + (x.ok ? ' gold' : '') + '" data-r="' + x.r + '"' + (x.ok ? '' : ' disabled') + '>Evolve</button></div>';
    }).join('') + '<div class="btns"><button class="btn ghost block" data-x="no">Not now</button></div></div>';
    var m = openModal(h, { top: true });
    m.querySelector('[data-x=no]').onclick = function () { closeModal(m); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-r]'), function (b) {
      b.onclick = function () {
        var r = E.evolveSpirit(S, id, b.getAttribute('data-r')); if (r.error) return toast(r.error);
        closeModal(m); save(); sfx('evolve'); buzz([60, 40, 120]); render(); checkProgress();
        sysMsg('Mythos', 'EVOLUTION', '<div class="evo"><div class="evo-to f' + r.form.idx + '">' + spiritImg(id, r.form.art, 2.6) + '</div></div>' +
          '<b>' + esc(r.prev) + '</b> has become<br><b class="gold" style="font-size:18px">' + esc(r.form.name) + '</b><br><br>' + esc(r.form.desc) + (r.bankLevels ? '<br><br><span class="green">Its saved experience gave it ' + r.bankLevels + ' level' + (r.bankLevels > 1 ? 's' : '') + '.</span>' : ''), 'evo');
      };
    });
  }
  function rebirthModal(id) {
    var a = S.allies[id]; if (!a) return;
    var F = E.allyFormA(id, a), d = E.allyDef(id), g = Math.min(E.rebirthGain(a), Math.max(0, 60 - (a.legacy || 0)));
    confirmBox('Rebirth ' + (a.nick || F.name) + '? It goes back to ' + d.name + ' at Lv 1 and keeps +' + g + '% strength for good' + (a.legacy ? ' (+' + Math.round(((a.legacy || 0) + g) * 10) / 10 + '% in all)' : '') + '. Bond, tier and every form it has reached stay, and it earns triple XP until it is back to Lv ' + a.lvl + '. The higher its level now, the more strength it keeps.', 'Rebirth', function () {
      var r = E.rebirthSpirit(S, id); if (r.error) return toast(r.error);
      save(); sfx('evolve'); render(); checkProgress();
      sysMsg('Mythos', 'REBORN', '<div class="evo"><div class="evo-to">' + spiritImg(id, 0, 2.4) + '</div></div><b>' + esc(r.prev) + '</b> is <b class="gold">' + esc(r.name) + '</b> again.<br><br>It keeps <b class="green">+' + r.gain + '%</b> strength (+' + r.legacy + '% in all). Every form it has reached stays open, and it earns <b>triple XP</b> until it is back to Lv ' + (r.peak || 1) + '.', 'evo');
    });
  }
  ACTIONS.spirit = function (id) {
    var a = E.allyDef(id), own = S.allies[id];
    if (own) E.ensureAlly(own);
    var lvl = own ? own.lvl : 1, F = E.allyForm(id, lvl), nx = E.allyNextForm(id, lvl), p = S.player, bl = E.bondPlaysLeft(S);
    var line = routeTree(id, own);
    var L = loreOf(id), chapters = '';
    var LF = allForms(id), curKey = own ? E.allyFormA(id, own).key : LF[0].key;
    if (L.lore || LF.length || window.WORLD_LORE) {
      // v5.1: a gallery of every form. Undiscovered ones are dark shapes; tap a discovered one to see its art and read its chapter.
      chapters = '<div class="lore"><div class="ptitle">Lore<small>Tap a form you have discovered to look at it.</small></div>' + '<p class="small lore-txt">' + esc(taleOf(id)) + '</p>' +
        '<div class="lore-view" data-x="lview"></div><div class="lore-gal">' + LF.map(function (G) {
          var sn = formSeen(id, own, G);
          return '<button class="lore-th' + (sn ? '' : ' unseen') + (G.key === curKey ? ' on' : '') + '" data-lk="' + esc(G.key) + '"' + (sn ? '' : ' disabled') + '>' + (sn ? auraArt(id, G, 54) : artImg(spiritArt(id, G.art), 54)) + '<span class="tiny">' + (sn ? esc(G.name) : '???') + '</span></button>';
        }).join('') + '</div>' +
        '<div class="tiny muted" style="margin-top:6px">' + LF.filter(function (G) { return formSeen(id, own, G); }).length + ' of ' + LF.length + ' forms discovered</div></div>';
    }
    var h = '<div class="panel spm" style="--gc:' + a.color + '"><div class="sp-hero">' + (own ? holoCard(id, F, a) : artImg(spiritArt(id, F.idx), 150)) + '</div>' +
      '<div class="ct center">' + esc(F.name) + (own ? ' <button class="nickbtn" data-x="nick" aria-label="Nickname">\u270E</button>' : '') + '</div>' + (F.species || ((F.species || F.name) !== a.name && !a.legend && !a.mythic && !a.god) ? '<div class="center muted small">' + esc(F.species ? F.species : '') + ((F.species || F.name) !== a.name && !a.legend && !a.mythic && !a.god ? (F.species ? ' \u00B7 ' : '') + esc(a.name) + ' line' : '') + '</div>' : '') + '<div class="center small">' + rarChip(a.rarity) + ' ' + elName(a.el) + ' \u00B7 ' + esc(a.role) + '</div>' +
      '<p class="small" style="margin:10px 0">' + esc(F.desc || a.desc) + '</p>' +
      '<div class="evo-web">' + line + '</div>' + (E.spiritHabitat && !a.secret ? '<div class="btns" style="margin:6px 0"><button class="btn small ghost block" data-x="habitat">' + GI('treasure-map', null, 16) + ' Where to find it</button></div>' : '') +
        ((a.legend || a.god) && ((S.cineSeen || {})[a.id] || (S.allies[a.id] && !a.god)) && legendCineShots(a.id) ? '<div class="btns" style="margin:0 0 6px"><button class="btn small ghost block" data-act="legcine" data-arg="' + a.id + '">' + GI('sun', null, 16) + ' Watch its first scene</button></div>' : '') + chapters;
    if (own) {
      var need = E.allyXpNeeded(own.lvl), maxed = own.lvl >= E.MAX_ALLY_LVL;
      h += '<div class="sl">Lv ' + own.lvl + '/' + E.MAX_ALLY_LVL + (maxed ? ' \u00B7 MAX' : ' \u00B7 ' + own.xp + '/' + need + ' XP') + ' \u00B7 Call ' + a.call + ' MP</div><div class="bar sp"><i style="width:' + (maxed ? 100 : own.xp / need * 100) + '%"></i></div>' +
        evoInfo(id, own) +
        '<div class="sl pink">\u2665 Bond ' + (own.bond || 0) + '/' + E.MAX_BOND + ' \u00B7 ' + E.bondText(id, Math.max(1, own.bond || 0)) + ' when summoned</div>' + (bondTasteLine(id) ? '<div class="sl small muted">' + esc((own.nick || F.name) + ' ' + bondTasteLine(id)) + '</div>' : '') +
        (E.FINISHERS && E.FINISHERS[(E.allyDef(id) || {}).el] ? '<div class="sl ' + ((own.bond || 0) >= E.FINISH_BOND ? 'gold' : 'muted') + '">Team finisher' + ((own.bond || 0) >= E.FINISH_BOND ? '' : ' at bond ' + E.FINISH_BOND) + ': ' + esc(E.FINISHERS[E.allyDef(id).el].name) + ' \u00B7 ' + esc(E.FINISHERS[E.allyDef(id).el].desc) + '</div>' : '') +
        (own.battles ? '<div class="sl muted">' + own.battles + ' battles \u00B7 ' + own.kills + ' defeated</div>' : '');
      var abl = E.spiritAbilities(id, own.lvl), fld = E.FIELD[a.el];
      h += '<div class="abil"><div class="ptitle">Abilities<small>Used on its own in battle, or on your order with the Mythos button.</small></div>' + abl.map(function (ab) {
        return '<div class="ab-row' + (ab.learned ? '' : ' locked') + '"><b>' + esc(ab.name) + '</b> <span class="muted small">' + (ab.learned ? 'every ' + ab.cd + ' turns' : 'learns at Lv ' + ab.at) + '</span><div class="small">' + esc(ab.desc) + '</div></div>';
      }).join('') + (fld ? '<div class="ab-row' + (own.lvl >= E.FIELD_LVL ? '' : ' locked') + '"><b>' + esc(fld.name) + '</b> <span class="muted small">map \u00B7 ' + (own.lvl >= E.FIELD_LVL ? 'learned' : 'learns at Lv ' + E.FIELD_LVL) + '</span><div class="small">' + esc(fld.desc) + '</div></div>' : '') + '</div>';
      var tier = E.tierOf(S, id), tc = E.tierCost(S, id), ess = (S.essence || {})[id] || 0;
      h += '<div class="tierbox"><div class="row"><b>Tier ' + '\u2605'.repeat(tier) + '\u2606'.repeat(E.TIER_MAX - tier) + '</b><span class="spacer"></span>' + rarChip(E.tierRarity(id, tier)) + '</div>' +
        '<div class="small muted">' + esc(a.name) + ' Essence: <b class="ess">' + ess + '</b>' + (tc ? ' \u00B7 next tier needs ' + tc.ess + ' essence + \u25C6 ' + tc.cr + ' (+20% HP and damage)' : ' \u00B7 highest tier') + '. Fight this Mythos in the wild or in a Trial to collect essence.</div>' +
        (tc ? '<button class="btn small gold" data-x="tier"' + (ess < tc.ess || p.crystals < tc.cr ? ' disabled' : '') + ' style="margin-top:6px">Raise tier</button>' : '') + '</div>';
      var c = maxed ? 0 : E.trainCost(a, own.lvl);
      var atCap = own.lvl >= (E.LVL_CAP[own.stage | 0] || E.MAX_ALLY_LVL), eo = E.evolveOptions(S, id);
      h += '<div class="btns" style="margin-top:10px">' + (eo && !eo.max && eo.lvlOk ? '<button class="btn gold" data-x="evolve">Evolve</button>' : '') + ((own.stage | 0) >= 1 ? '<button class="btn" data-x="rebirth">Rebirth</button>' : '') + (!maxed && !atCap ? '<button class="btn" data-x="train"' + (p.crystals < c ? ' disabled' : '') + '>Train \u00B7 \u25C6 ' + c + '</button>' : '') +
        ((own.bond || 0) < E.MAX_BOND ? '<button class="btn pinkb" data-x="bond"' + (bl ? '' : ' disabled') + '>\u2665 Bond</button>' : '') +
        '<button class="btn ' + (E.ensureParty(S).ids.indexOf(id) >= 0 ? 'ghost' : 'gold') + '" data-x="party">' + (E.ensureParty(S).ids.indexOf(id) >= 0 ? 'Leave party' : 'Add to party') + '</button>' +
        '<button class="btn ghost" data-x="close">Close</button></div>';
    } else {
      if (a.mythic) h += '<div class="sl muted">A mythic zodiac Mythos. The only way to get it is to beat its raid boss on the Hunt tab, then win the catch roll.</div>' + '<div class="btns" style="margin-top:10px"><button class="btn ghost" data-x="close">Close</button></div>';
      else if (a.land && !a.legend) h += '<div class="sl muted">Catch it in the wild in ' + esc((E.LANDS[a.land] || {}).name || 'a far land') + ': ' + wildWhere(a) + '.</div>' + '<div class="btns" style="margin-top:10px"><button class="btn ghost" data-x="close">Close</button></div>';
      else h += '<div class="sl muted">' + (a.legend ? 'A legend. It is never found by chance: track it down in Hunt \u203A Legends.' : 'Catch it in the wild: ' + wildWhere(a) + '.') + '</div>' +
        '<div class="btns" style="margin-top:10px"><button class="btn ghost" data-x="close">Close</button></div>';
    }
    h += '</div>';
    var o = openModal(h, { top: true });
    o.querySelector('[data-x=close]').onclick = function () { closeModal(o); };
    var tr = o.querySelector('[data-x=train]'); if (tr) tr.onclick = function () { closeModal(o); ACTIONS.upg(id); };
    var evb = o.querySelector('[data-x=evolve]'); if (evb) evb.onclick = function () { closeModal(o); evoModal(id); };
    var rbb = o.querySelector('[data-x=rebirth]'); if (rbb) rbb.onclick = function () { closeModal(o); rebirthModal(id); };
    var nk = o.querySelector('[data-x=nick]'); if (nk) nk.onclick = function () { closeModal(o); nickModal(id); };
    var hb = o.querySelector('[data-x=habitat]'); if (hb) hb.onclick = function () { habitatModal(id); };
    var hc = o.querySelector('.holo'); if (hc) holoBind(hc);
    var lv = o.querySelector('[data-x=lview]');
    function loreShow(k) {
      var G = LF.filter(function (x) { return x.key === k; })[0]; if (!G || !lv || !formSeen(id, own, G)) return;
      Array.prototype.forEach.call(o.querySelectorAll('.lore-th'), function (b) { b.classList.toggle('on', b.getAttribute('data-lk') === k); });
      lv.innerHTML = '<div class="lore-big">' + auraArt(id, G, 170) + '</div><div class="lore-ch"><b>' + esc(G.name) + (G.key === curKey && own ? ' <span class="tiny gold">NOW</span>' : '') + '</b><span class="small">' + esc(formLore(id, G)) + '</span></div>';
    }
    Array.prototype.forEach.call(o.querySelectorAll('.lore-th'), function (b) { b.onclick = function () {
      if (b.disabled) return; var k = b.getAttribute('data-lk'); loreShow(k);
      mythosCry(id, LF.filter(function (x) { return x.key === k; })[0]);
    }; });
    if (lv) lv.addEventListener('click', function (ev) {
      var big = ev.target.closest('.lore-big'); if (!big) return;
      var k = (o.querySelector('.lore-th.on') || {}).getAttribute ? o.querySelector('.lore-th.on').getAttribute('data-lk') : curKey;
      mythosCry(id, LF.filter(function (x) { return x.key === k; })[0]); big.classList.remove('crying'); void big.offsetWidth; big.classList.add('crying');
    });
    bindCry(o, id, own ? E.allyFormA(id, own) : LF[0], '.sp-hero');
    loreShow(curKey);
    setTimeout(function () { tutMaybe(['spirit'], 500, true); }, 0);
    var bo = o.querySelector('[data-x=bond]'); if (bo) bo.onclick = function () { closeModal(o); ACTIONS.bond(id); };
    var pa = o.querySelector('[data-x=party]'); if (pa) pa.onclick = function () { closeModal(o); partyToggle(id); };
    var ti = o.querySelector('[data-x=tier]'); if (ti) ti.onclick = function () {
      var r = E.raiseTier(S, id); if (r.error) { toast(r.error); return; }
      save(); closeModal(o); render(); buzz(60);
      sysMsg('Mythos', 'TIER UP', spiritImg(id, E.allyForm(id, S.allies[id].lvl).idx, 2.4) + '<br><b>' + esc(E.allyDef(id).name) + '</b> rose to tier ' + r.tier + ' (' + E.SPIRIT_RARITY[r.rarity].name + ').<br><span class="muted small">+20% HP and damage.</span>');
    };
  };
  function codexView() {
    var f = ui.codexEl || 'all', h = '<div class="chips-row">' + [['all', 'All']].concat(E.EL_KEYS.map(function (k) { return [k, E.ELEMENTS[k].name]; })).concat([['legendary', 'Legendary'], ['areas', 'By area']]).map(function (o) {
      return '<button class="fchip' + (f === o[0] ? ' on' : '') + '" data-act="codexel" data-arg="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (f === 'areas' && E.areaCounts) return h + codexAreas();
    var list = E.ALLIES.filter(function (a) { return (!a.secret || S.allies[a.id]) && (f === 'all' || (f === 'legendary' ? a.legend : a.el === f && !a.legend)); });
    // v7.6: find a Mythos by any of its names you have seen
    h += '<div class="cx-find"><input id="codexq" class="inp" type="search" autocomplete="off" placeholder="Find a Mythos by name" value="' + esc(ui.codexQ || '') + '"></div>';
    h += '<div class="spgrid codex">';
    list.forEach(function (a) {
      var own = S.allies[a.id], fi = own ? E.allyFormA(a.id, own).art : 0, nm = [a.name];
      if (own && own.seen) Object.keys(own.seen).forEach(function (k) { var nn = (window.ASCEND_NAMES || {})[k]; if (nn) nm.push(nn); });
      if (own && own.nick) nm.push(own.nick);
      h += '<div class="spcard r-' + a.rarity + (own ? '' : ' unknown') + '" data-nm="' + esc(nm.join('|').toLowerCase()) + '" data-act="spirit" data-arg="' + a.id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(a.id, fi), 72) +
        '<div class="spn">' + esc(own ? E.allyForm(a.id, own.lvl).name : a.name) + '</div><div class="spm">' + elBadge(a.el) + ' ' + (own ? 'Lv ' + own.lvl : 'Wild') + '</div></div>';
    });
    return h + '</div>';
  }
  ACTIONS.codexel = function (v) { ui.codexEl = v; ui.codexArea = null; render(); };
  // v7.6: caught counts per area, grouped by region; tap an area to see who you still need there
  function cap1(x) { x = String(x || ''); return x.charAt(0).toUpperCase() + x.slice(1); }
  function caughtTag(c, n) { return '<span class="ctag' + (c >= n ? ' full' : '') + '">' + c + '/' + n + '</span>'; }
  function codexAreas() {
    var regs = E.areaCounts(S), h = '', open = ui.codexArea;
    regs.forEach(function (R) {
      var locked = E.landOpen && R.land && !E.landOpen(S, R.land);
      h += '<div class="panel area-reg"><div class="ar-head"><div><div class="ct">' + esc(R.name) + '</div><div class="small muted">Lv ' + E.showLv(R.lvl[0]) + '\u2013' + E.showLv(R.lvl[1]) + (locked ? ' \u00B7 locked' : '') + '</div></div>' +
        '<div class="ar-tot">Caught ' + caughtTag(R.caught, R.total) + '</div></div>';
      R.zones.forEach(function (z) {
        var isOpen = open === z.zid;
        h += '<div class="ar-row' + (isOpen ? ' open' : '') + '" data-act="codexarea" data-arg="' + z.zid + '"><span>' + esc(cap1(z.name)) + ' <span class="muted small">Lv ' + E.showLv(z.lvl[0]) + '\u2013' + E.showLv(z.lvl[1]) + '</span></span>' + caughtTag(z.caught, z.total) + '</div>';
        if (isOpen) {
          var miss = z.ids.filter(function (id) { return !S.allies[id]; });
          h += '<div class="ar-miss">' + (miss.length ? '<div class="small muted">Still to catch here:</div><div class="spgrid codex">' + miss.map(function (id) { var a = E.allyDef(id);
            return '<div class="spcard r-' + a.rarity + ' unknown" data-act="spirit" data-arg="' + id + '" style="--gc:' + a.color + '">' + artImg(spiritArt(id, 0), 56) + '<div class="spn">' + esc(a.name) + '</div><div class="spm">' + elBadge(a.el) + ' ' + esc(cap1(a.rarity)) + '</div></div>'; }).join('') + '</div>'
            : '<div class="small green">You have every Mythos that lives here.</div>') + '</div>';
        }
      });
      h += '</div>';
    });
    return h + '<div class="small muted center">Counts cover the Mythos that live in the wild. Legends, raid Mythos and anything hidden are not counted.</div>';
  }
  ACTIONS.codexhere = function (v) { ui.tab = 'spirits'; ui.spview = 'codex'; ui.codexEl = 'areas'; ui.codexArea = +v; render(); };
  ACTIONS.codexarea = function (v) { ui.codexArea = ui.codexArea === +v ? null : +v; render(); };

  // ---------- HERO ----------
  ACTIONS.heroview = function (v) { ui.heroview = v; render(); $('#main').scrollTop = 0; };
  VIEWS.hero = function () {
    var hv = ui.heroview || 'status', dot = S.player.points > 0 || !!E.classChoice(S);
    var h = segBar('heroview', hv, [['status', 'Status', 'mailed-fist', S.player.points > 0], ['class', 'Class', 'sword-brandish', !!E.classChoice(S)], ['gear', 'Gear', 'checked-shield']]);
    if (hv === 'class') return h + '<div class="view-title">Class</div>' + prestigePanel() + classView();
    if (hv === 'gear') return h + VIEWS.gear();
    var st = VIEWS.status();
    return h + st.replace(/^[\s\S]*?<div class="view-title">/, '<div class="view-title">');
  };
  function prestigePanel() {
    var p = S.player, c = E.canPrestige(S), leg = E.legacyPath(S);
    var h = '<div class="card prestige"><div class="row">' + GI('laurels-trophy', '#ffd36a', 34) + '<div style="flex:1"><div class="eyebrow">PRESTIGE ' + (p.prestige ? 'RANK ' + p.prestige : '') + '</div>' +
      '<div class="ct">Walk another class line</div></div></div>' +
      '<p class="small">Reach a master class and Lv ' + E.showLv(E.PRESTIGE_LEVEL) + ', then start a new class line from Lv 1 whenever you like. The higher you climb first, the more it pays: +' + E.PRESTIGE_STATS + ' to every stat at Lv ' + E.showLv(E.PRESTIGE_LEVEL) + ', one more for every 25 levels after that, up to +' + (E.PRESTIGE_STATS + 4) + ' at Lv ' + E.MAX_PLAYER_LVL + '. You keep every skill you learned, your stats, gear, Mythos and crystals. Earlier class lines still give half their passive bonus, and each prestige gives +10% XP. Up to ' + E.MAX_PRESTIGE + ' prestiges.</p>' + (c.ok ? '<div class="small gold">Prestige now for +' + E.prestigeStats(S) + ' to every stat.</div>' : '');
    if (leg.length) h += '<div class="small">Mastered: ' + leg.filter(function (id) { return E.CLASSES[id].tier === 3; }).map(function (id) { return '<b style="color:' + E.CLASSES[id].color + '">' + esc(E.CLASSES[id].name) + '</b>'; }).join(', ') + '</div>';
    h += '<button class="btn block' + (c.ok ? ' gold' : '') + '" style="margin-top:8px" data-act="prestige"' + (c.ok ? '' : ' disabled') + '>' + (c.ok ? 'Prestige now' : esc(c.why)) + '</button></div>';
    return h;
  }
  ACTIONS.prestige = function () {
    confirmBox('Prestige now? You go back to Lv 1 and pick a new class line. You keep your skills, stats, gear, Mythos and crystals.', 'Prestige', function () {
      var r = E.prestige(S); if (!r.ok) { toast(r.why); return; }
      save(); render();
      sysMsg('Prestige', 'PRESTIGE ' + r.prestige, 'You begin again, stronger than before: +' + r.gain + ' to every stat.<br><br>Every skill you learned stays with you. Pick a new base class at Lv ' + E.showLv(E.CLASS_TIER_LEVEL[1]) + '.');
    }, true);
  };

  // ---------- lifecycle ----------
  function onFocus() {
    try { widgetDonePoll(); } catch (e) { }
    if (staleSave()) return;
    energyTick();
    try { if (window.SFX) { soundSettings(); SFX.resume(); moodMusic(); } } catch (e) { }
    livePoll(true);
    tickTimers();
    if (!ui.battle && !modalStack.length && !S.needStarter && (S.openingDone === undefined || S.openingDone === true)) checkEvent();
    var evs = E.rollover(S);
    if (evs.length) { save(); if (!ui.battle) render(); handleEvents(evs); }
    if (!ui.battle) checkProgress();
    if (S.settings.autoClip === false) return;
    if (modalStack.length || ui.battle) { ui.pendingCheck = true; return; }
    ui.pendingCheck = false;
    var changed = true;
    try { changed = Native ? Native.clipChanged() : false; } catch (e) { changed = true; }
    if (changed) {
      var t = readClip();
      if (t && t !== ui.lastClip) {
        ui.lastClip = t;
        var o = E.parseOrders(t);
        if (o && hashStr(t) !== S.lastOrderHash) showOrders(o, t);
      }
    }
  }
  window.onAppFocus = onFocus;
  if (!IS_BG) setTimeout(function () { try { widgetDonePoll(); } catch (e) { } }, 900);
  // v5.0: background sync. Android opens a hidden copy of the app every 15 minutes or so while you're not using it:
  // it applies watch taps and quest orders, sends your stats to the watch and refreshes the widget, then closes.
  if (IS_BG) setTimeout(function () {
    (async function () {
      try { energyTick(); } catch (e) { }
      try { widgetDonePoll(); } catch (e) { }
      try { if (liveReady()) { live.busy = false; await livePoll(true); await liveReport(true); } } catch (e) { }
      try { save(); } catch (e) { }
      setTimeout(function () { try { Native.bgDone(); } catch (e) { } }, 1500);
    })();
  }, 1200);
  // v3.9: the home screen widget opens straight to a screen
  // ---------- v6.1 Live Duel: real-time PvP with a friend by room code. No auto, no speed controls. ----------
  var PV = null;
  var PVP_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function pvpCode() { var c = ''; for (var i = 0; i < 5; i++) c += PVP_ALPHA.charAt(Math.floor(Math.random() * PVP_ALPHA.length)); return c; }
  function pvpRand32() { try { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0]; } catch (e) { return Math.floor(Math.random() * 4294967295); } }
  function pvpSalt() { return pvpRand32().toString(36) + pvpRand32().toString(36); }
  function pvpPeerId(code) { return 'ascend-duel-' + code.toLowerCase(); }
  function loadPeer(cb) {
    if (window.__PVP_FAKE__ || window.Peer) return cb(true);
    var sc = document.createElement('script'); sc.src = 'vendor/peerjs.min.js';
    sc.onload = function () { cb(!!window.Peer); }; sc.onerror = function () { cb(false); };
    document.body.appendChild(sc);
  }
  function duelPanel() {
    return '<div class="panel arena"><div class="ptitle">Live Duel<small>Fight a friend in real time, turn by turn</small></div>' +
      '<div class="muted small">One of you hosts and reads out the room code, the other joins with it. You each pick your own moves, with ' + E.PVP.TURN_SECS + ' seconds a turn. Works between Android and iPhone. Wins share the friend duel rewards (' + Math.max(0, E.DUEL_REWARDS - E.duelState(S).paid) + ' left today).</div>' +
      '<div class="btns" style="margin-top:8px"><button class="btn small gold" data-act="pvphost">Host a room</button><button class="btn small" data-act="pvpjoin">Join a room</button></div></div>';
  }
  function pvpClose(silent) {
    if (!PV) return;
    var p = PV; PV = null;
    clearInterval(p.timer);
    try { if (p.conn && p.conn.open && !silent) p.conn.send({ t: 'bye' }); } catch (e) { }
    setTimeout(function () { try { if (p.conn) p.conn.close(); } catch (e) { } try { if (p.peer) p.peer.destroy(); } catch (e) { } }, 300);
    if (p.modal) closeModal(p.modal);
  }
  function pvpModal() {
    if (PV.modal && PV.modal.isConnected) return PV.modal;
    PV.modal = openModal('<div class="panel pvp" id="pvpbox"></div>', { top: true, sticky: true, onClose: function () { if (PV && !PV.closing) { PV.closing = true; pvpClose(); } } });
    PV.modal.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pv]'); if (!b || b.disabled) return;
      pvpAct(b.getAttribute('data-pv'), b.getAttribute('data-arg'));
    });
    return PV.modal;
  }
  function pvpSet(state, msg) { if (!PV) return; PV.state = state; PV.msg = msg || ''; pvpDraw(); }
  function pvpStart(host, code) {
    if (PV) pvpClose(true);
    PV = { host: host, code: code || '', state: 'loading', myTurn: {}, foeCommit: {}, foeMove: {}, sentReveal: {}, fps: {}, seed: pvpRand32(), snap: E.PVP.snapshot(S) };
    pvpModal(); pvpDraw();
    loadPeer(function (ok) {
      if (!PV) return;
      if (!ok) return pvpSet('error', 'Live duels need an internet connection. Check it and try again.');
      if (host) pvpHost(); else pvpSet('join');
    });
  }
  function newPeer(id) { return window.__PVP_FAKE__ ? window.__PVP_FAKE__.peer(id) : id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 }); }
  function pvpHost() {
    var code = pvpCode(); PV.code = code; pvpSet('opening');
    var peer = PV.peer = newPeer(pvpPeerId(code));
    peer.on('open', function () { if (PV && PV.peer === peer) pvpSet('hosting'); });
    peer.on('connection', function (c) { if (!PV || PV.conn) { try { c.close(); } catch (e) { } return; } pvpAttach(c); });
    peer.on('error', function (e) {
      if (!PV || PV.peer !== peer) return;
      if (e && e.type === 'unavailable-id') { try { peer.destroy(); } catch (x) { } return pvpHost(); }
      pvpSet('error', pvpErr(e));
    });
  }
  function pvpJoinCode(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) return toast('Room codes have 5 letters and numbers.');
    PV.code = code; pvpSet('connecting');
    var peer = PV.peer = newPeer(null);
    peer.on('open', function () {
      if (!PV || PV.peer !== peer) return;
      var c = peer.connect(pvpPeerId(code), { reliable: true }); pvpAttach(c);
      PV.joinTimer = setTimeout(function () { if (PV && PV.state === 'connecting') pvpSet('error', 'No room with the code ' + code + '. Check the code with your friend.'); }, 15000);
    });
    peer.on('error', function (e) { if (PV && PV.peer === peer) pvpSet('error', e && e.type === 'peer-unavailable' ? 'No room with the code ' + code + '. Check the code with your friend.' : pvpErr(e)); });
  }
  function pvpErr(e) { var t = e && e.type; return t === 'network' || t === 'server-error' || t === 'socket-error' ? 'Could not reach the duel service. Check your internet and try again.' : t === 'browser-incompatible' ? 'This device can\u2019t run live duels.' : 'The connection failed. Try again.'; }
  function pvpAttach(c) {
    PV.conn = c;
    c.on('open', function () { if (!PV || PV.conn !== c) return; clearTimeout(PV.joinTimer); pvpSet('hello'); c.send({ t: 'hello', v: E.PVP.V, snap: PV.snap, seed: PV.seed }); });
    c.on('data', function (m) { if (PV && PV.conn === c) pvpMsg(m); });
    c.on('close', function () { if (PV && PV.conn === c) pvpDrop('Your friend left the duel.'); });
    c.on('error', function () { if (PV && PV.conn === c) pvpDrop('The connection to your friend dropped.'); });
  }
  function pvpDrop(msg) {
    if (!PV || PV.state === 'over') return;
    if (PV.state === 'fight') { PV.result = { forfeit: true }; pvpSet('over', msg + ' The duel ends with no winner and no reward.'); }
    else pvpSet('error', msg);
    clearInterval(PV.timer);
  }
  function pvpMsg(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') return pvpDrop('Your friend left the duel.');
    if (m.t === 'hello') {
      if (PV.foe) return;
      var v = E.PVP.validate(m.snap); if (v.error) { try { PV.conn.send({ t: 'bye' }); } catch (e) { } return pvpSet('error', v.error); }
      var mine = E.PVP.validate(PV.snap).fighter;
      PV.foe = v.fighter; PV.foeSeed = (+m.seed) >>> 0;
      var a = PV.host ? mine : PV.foe, b = PV.host ? PV.foe : mine;
      PV.me = PV.host ? 0 : 1;
      PV.D = E.PVP.newDuel(a, b, (PV.host ? PV.seed ^ PV.foeSeed : PV.foeSeed ^ PV.seed) >>> 0);
      PV.target = 'h'; pvpTurnStart(); pvpSet('fight'); return;
    }
    if (!PV.D) return;
    var n = m.n | 0;
    if (m.t === 'commit') { PV.foeCommit[n] = String(m.h || ''); pvpMaybeReveal(n); return; }
    if (m.t === 'reveal') {
      if (!PV.foeCommit[n] || E.PVP.hashMove(m.a, m.salt) !== PV.foeCommit[n]) return pvpCheat('Your friend\u2019s move did not match what they locked in.');
      PV.foeMove[n] = m.a; pvpMaybeResolve(n); return;
    }
    if (m.t === 'sync') { PV.foeFp = PV.foeFp || {}; PV.foeFp[n] = m.fp; pvpCheckSync(n); }
  }
  function pvpCheat(msg) { try { PV.conn.send({ t: 'bye' }); } catch (e) { } PV.result = { forfeit: true }; clearInterval(PV.timer); pvpSet('over', msg + ' The duel was stopped.'); }
  function pvpTurnStart() {
    clearInterval(PV.timer); PV.deadline = Date.now() + E.PVP.TURN_SECS * 1000; PV.waitSince = 0;
    PV.timer = setInterval(function () {
      if (!PV || PV.state !== 'fight') return;
      var n = PV.D.turn, left = Math.ceil((PV.deadline - Date.now()) / 1000), el = document.getElementById('pvclock');
      if (!PV.myTurn[n]) { if (el) el.textContent = Math.max(0, left) + 's'; if (left <= 0) pvpCommit({ k: 'guard' }, true); }
      else if (!PV.foeMove[n]) { if (el) el.textContent = ''; if (Date.now() - PV.myTurn[n].at > 60000) { try { PV.conn.send({ t: 'bye' }); } catch (e) { } pvpDrop('Your friend stopped answering.'); } }
    }, 500);
  }
  function pvpCommit(a, timedOut) {
    var n = PV.D.turn; if (PV.myTurn[n]) return;
    var salt = pvpSalt(); PV.myTurn[n] = { a: a, salt: salt, at: Date.now(), timedOut: !!timedOut };
    PV.conn.send({ t: 'commit', n: n, h: E.PVP.hashMove(a, salt) });
    pvpMaybeReveal(n); pvpDraw();
  }
  function pvpMaybeReveal(n) { var my = PV.myTurn[n]; if (my && PV.foeCommit[n] && !PV.sentReveal[n]) { PV.sentReveal[n] = true; PV.conn.send({ t: 'reveal', n: n, a: my.a, salt: my.salt }); pvpMaybeResolve(n); } }
  function pvpMaybeResolve(n) {
    if (!PV.myTurn[n] || !PV.foeMove[n] || !PV.sentReveal[n] || PV.D.turn !== n) return;
    var mine = PV.myTurn[n].a, foe = PV.foeMove[n];
    E.PVP.resolve(PV.D, PV.me === 0 ? mine : foe, PV.me === 0 ? foe : mine);
    PV.fps[n] = E.PVP.fingerprint(PV.D);
    PV.conn.send({ t: 'sync', n: n, fp: PV.fps[n] }); pvpCheckSync(n);
    PV.lastLog = PV.D.log.slice(); if (PV.target !== 'h' && !(PV.D.sides[1 - PV.me].my[PV.target] && PV.D.sides[1 - PV.me].my[PV.target].hp > 0)) PV.target = 'h';
    if (PV.D.over) pvpFinish(); else { pvpTurnStart(); pvpDraw(); }
  }
  function pvpCheckSync(n) { if (PV && PV.fps[n] && PV.foeFp && PV.foeFp[n] && PV.fps[n] !== PV.foeFp[n] && PV.state !== 'over') pvpCheat('The two phones saw different results.'); }
  function pvpFinish() {
    clearInterval(PV.timer);
    var D = PV.D, won = D.winner === PV.me, draw = D.winner < 0;
    PV.result = draw ? { draw: true } : E.PVP.reward(S, won, PV.foe.l); PV.result.won = won; PV.result.draw = draw;
    if (!draw) { var st = E.duelState(S), id = 'live:' + PV.foe.n, rec = st.rec[id] = st.rec[id] || { name: PV.foe.n + ' (live)', w: 0, l: 0 }; if (won) rec.w++; else rec.l++; }
    save();
    pvpSet('over', draw ? 'A draw. Neither of you gave an inch.' : won ? 'You beat ' + PV.foe.n + '!' : PV.foe.n + ' wins this one.');
    if (PV.result.events) handleEvents(PV.result.events);
  }
  function pvpAct(k, arg) {
    if (!PV) return;
    if (k === 'close') { PV.closing = true; return pvpClose(); }
    if (k === 'again') { var h = PV.host; pvpClose(true); return pvpStart(h); }
    if (k === 'copy') { copyText(PV.code); return toast('Room code copied'); }
    if (k === 'join') { var inp = document.getElementById('pvcode'); return pvpJoinCode(inp ? inp.value : ''); }
    if (PV.state !== 'fight' || PV.myTurn[PV.D.turn]) return;
    if (k === 'tgt') { PV.target = arg === 'h' ? 'h' : +arg; return pvpDraw(); }
    if (k === 'atk') return pvpCommit({ k: 'attack', t: PV.target });
    if (k === 'sk') return pvpCommit({ k: 'skill', i: +arg, t: PV.target });
    if (k === 'guard') return pvpCommit({ k: 'guard' });
    if (k === 'pot') return pvpCommit({ k: 'potion' });
  }
  function pvBar(v, max, col) { return '<div class="bar" style="height:7px;margin:2px 0"><i style="width:' + Math.max(0, Math.min(100, v / max * 100)).toFixed(1) + '%;background:' + col + '"></i></div>'; }
  function pvSide(sd, foe) {
    var f = sd.f;
    var h = '<div class="pv-side' + (foe ? ' foe' : '') + '"><div class="row"><b style="flex:1">' + esc(f.n) + '</b><span class="small muted">Lv ' + f.l + ' \u00B7 ' + esc(f.c) + '</span></div>' +
      '<div' + (foe ? ' data-pv="tgt" data-arg="h"' : '') + ' class="pv-hero' + (foe && PV.target === 'h' ? ' tgt' : '') + '">' + '<div class="tiny">HP ' + sd.hp + ' / ' + sd.maxHp + (sd.stun ? ' \u00B7 stunned' : '') + (sd.burn ? ' \u00B7 burning' : '') + (sd.guard ? ' \u00B7 guarding' : '') + '</div>' + pvBar(sd.hp, sd.maxHp, '#ff5a7a') +
      '<div class="tiny">MP ' + sd.mp + ' / ' + sd.maxMp + ' \u00B7 potions ' + sd.potions + '</div>' + pvBar(sd.mp, sd.maxMp, '#7f8cff') + '</div>';
    h += '<div class="pv-my">' + sd.my.map(function (m, i) {
      return '<div' + (foe && m.hp > 0 ? ' data-pv="tgt" data-arg="' + i + '"' : '') + ' class="pv-m' + (m.hp <= 0 ? ' down' : '') + (foe && PV.target === i ? ' tgt' : '') + '">' + artImg(spiritArt(m.id, m.f), 40) + '<div style="flex:1;min-width:0"><div class="tiny">' + esc(m.n) + '</div>' + pvBar(m.hp, m.maxHp, '#5fd38a') + '<div class="tiny muted">' + m.hp + ' / ' + m.maxHp + '</div></div></div>';
    }).join('') + '</div></div>';
    return h;
  }
  function pvpDraw() {
    if (!PV || !PV.modal) return;
    var box = PV.modal.querySelector('#pvpbox'); if (!box) return;
    try { if (window.SFX && !S.settings.mute) SFX.music(PV.state === 'fight' ? 'duel' : 'town'); } catch (e) { }
    var h = '<div class="ptitle">Live Duel' + (PV.code ? '<small>Room ' + esc(PV.code) + '</small>' : '') + '</div>';
    if (PV.state === 'loading' || PV.state === 'opening') h += '<div class="center muted" style="margin:18px 0">Opening a room\u2026</div>';
    else if (PV.state === 'hosting') h += '<div class="center" style="margin:10px 0"><div class="muted small">Tell your friend this code. They tap Join a room in Hunt \u203A Arena.</div><div class="pv-code">' + esc(PV.code) + '</div><button class="btn small ghost" data-pv="copy">Copy code</button><div class="muted small" style="margin-top:10px">Waiting for your friend\u2026 Keep this screen open.</div></div>';
    else if (PV.state === 'join') h += '<div class="field"><label>Room code from your friend</label><input id="pvcode" maxlength="5" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:4px;text-align:center;font-size:22px"></div><div class="btns"><button class="btn gold" data-pv="join">Join</button></div>';
    else if (PV.state === 'connecting' || PV.state === 'hello') h += '<div class="center muted" style="margin:18px 0">' + (PV.state === 'hello' ? 'Connected. Getting ready\u2026' : 'Looking for room ' + esc(PV.code) + '\u2026') + '</div>';
    else if (PV.state === 'error') h += '<div class="center" style="margin:14px 0"><div class="red">' + esc(PV.msg) + '</div></div>';
    else if (PV.state === 'fight' || PV.state === 'over') {
      var D = PV.D, me = D.sides[PV.me], foe = D.sides[1 - PV.me], n = D.turn, mine = PV.myTurn[n];
      h += pvSide(foe, true) + '<div class="pv-log small">' + (PV.lastLog && PV.lastLog.length ? PV.lastLog.map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') : '<div class="muted">Turn 1. Tap one of their Mythos to aim at it, or keep aiming at ' + esc(foe.f.n) + '.</div>') + '</div>' + pvSide(me, false);
      if (PV.state === 'fight') {
        if (mine) h += '<div class="center muted small" style="margin:8px 0">' + (mine.timedOut ? 'Time ran out, so you guard. ' : '') + 'Move locked in. Waiting for ' + esc(foe.f.n) + '\u2026</div>';
        else {
          var tn = PV.target === 'h' ? foe.f.n : foe.my[PV.target].n;
          h += '<div class="row small" style="margin:6px 0"><span style="flex:1">Turn ' + n + ' of ' + E.PVP.MAX_TURNS + ' \u00B7 aiming at <b>' + esc(tn) + '</b></span><b class="gold" id="pvclock">' + Math.max(0, Math.ceil((PV.deadline - Date.now()) / 1000)) + 's</b></div>' +
            '<div class="pv-acts"><button class="btn small gold" data-pv="atk">Attack</button>' +
            me.f.sk.map(function (k, i) { var ok = E.PVP.legal(D, PV.me, { k: 'skill', i: i, t: PV.target }); return '<button class="btn small" data-pv="sk" data-arg="' + i + '"' + (ok ? '' : ' disabled') + '>' + esc(k.n) + '<br><span class="tiny">' + k.mp + ' MP</span></button>'; }).join('') +
            '<button class="btn small ghost" data-pv="guard">Guard</button><button class="btn small ghost" data-pv="pot"' + (E.PVP.legal(D, PV.me, { k: 'potion' }) ? '' : ' disabled') + '>Potion (' + me.potions + ')</button></div>';
        }
      } else {
        var r = PV.result || {};
        h += '<div class="center" style="margin:10px 0"><div class="ct' + (r.won ? ' gold' : '') + '">' + esc(PV.msg) + '</div>' + (D.timeUp ? '<div class="small muted">Time limit reached, so the most HP left decided it.</div>' : '') +
          (r.paid ? '<div class="small">+' + r.cr + ' crystals, +' + r.xp + ' XP</div>' : r.won ? '<div class="small muted">No duel rewards left today.</div>' : '') + '</div>';
      }
    }
    if (PV.state === 'over' || PV.state === 'error') h += '<div class="btns"><button class="btn" data-pv="again">' + (PV.host ? 'Host again' : 'Join another') + '</button><button class="btn ghost" data-pv="close">Close</button></div>';
    else if (PV.state !== 'fight') h += '<div class="btns"><button class="btn ghost" data-pv="close">Cancel</button></div>';
    else h += '<div class="btns"><button class="btn small ghost" data-pv="close">Leave duel</button></div>';
    box.innerHTML = h;
    if (PV.state === 'join') { var ip = document.getElementById('pvcode'); if (ip) ip.focus(); }
  }
  ACTIONS.pvphost = function () { pvpStart(true); };
  ACTIONS.pvpjoin = function () { pvpStart(false); };
  if (window.__ASCEND_TEST__) window.__ascend = { S: function () { return S; }, ui: ui, PV: function () { return PV; }, formLore: formLore, formLore0: formLore0, taleOf: taleOf, allForms: allForms, ACTIONS: ACTIONS, render: function () { render(); }, cards: function () { return watchCards(); }, codex: function () { return codexWatch(); }, tonight: function () { return tonightSummary(); }, areas: function () { return areasWatch(); }, twPeople: function () { return twPeople(); }, twMap: function () { return twMap(); }, twSpots: function (m) { return twIndoorSpots(m); }, twReach: function (m, f) { return twReach(m, f); }, startBattleUi: function (r) { startBattleUi(r); }, battleAction: function (k, v, t) { return battleAction(k, v, t); }, scheduleAuto: function () { scheduleAuto(); }, playCinema: function (a, b, c) { return playCinema(a, b, c); }, playScene: function (a, b, c) { return playScene(a, b, c); }, battleKind: function (b) { return battleKind(b); }, bgKey: function (b) { return battleBgKey(b); }, enterTown: function (t) { enterTown(t); }, startDungeonUi: function (r) { startDungeonUi(r); } };
  window.openFromWidget = function (g) {
    if (ui.battle) return;
    if (g === 'hunt') { if (S.dungeon) { render(); openDungeon(); return; } ui.tab = 'hunt'; ui.hview = 'map'; }
    else if (g === 'quests') ui.tab = 'quests';
    else return;
    closeDungeon(); render(); var m = $('#main'); if (m) m.scrollTop = 0;
  };
  window.onAppPause = function () { save(); try { if (window.SFX) SFX.pause(); } catch (e) { } };
  window.onAndroidBack = function () {
    if (modalStack.length) { var top = modalStack[modalStack.length - 1]; closeModal(top.el); return true; }
    if (ui.battle) {
      if (ui.bsub) { ui.bsub = null; renderBattle(); return true; }
      if (ui.battle.over) { battleAction('leave'); return true; }
      toast('Use Flee to leave a Gate'); return true;
    }
    if (ui.tab !== 'quests') { ui.tab = 'quests'; render(); return true; }
    return false;
  };

  // boot
  sprRebuild();
  var bootEvents = E.rollover(S);
  save(); pushSettings();
  render();
  handleEvents(bootEvents.filter(function (e) { return e.type === 'penalty'; }));
  if (!S.welcomed && !(S.needStarter && S.openingDone !== true)) {
    S.welcomed = true; save();
    sysMsg('System', 'YOU HAVE BEEN CHOSEN',
      'Your daily tasks are now <b>quests</b>.<br>Finish them to earn XP, crystals and energy.<br><br>Level up, assign stats, clear Gates, and bind Mythos to fight beside you.<br><br>' +
      'Add your own quests with the + button on the Quests tab.', '', function () { openChapter('c0'); });
    S.story.seen.c0 = true;
    setTimeout(function () { ensurePermission(); }, 400);
  }
  checkProgress();
  setTimeout(onFocus, 300);
  if (S.needStarter) setTimeout(function () { if (!ui.starterOpen) showStarter(); }, 450);
  var dayNow = E.dayKey();
  setInterval(function () {
    if (E.dayKey() !== dayNow) { dayNow = E.dayKey(); var evs = E.rollover(S); save(); if (!ui.battle) render(); handleEvents(evs); }
  }, 60000);
})();
