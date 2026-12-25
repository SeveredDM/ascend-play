/* Ascend v4.2: the item shop (Hunt > Shop) and your bag.
   Some items go straight to what you already carry (potions, tonics, seals, shards, streak shields);
   the rest wait in your bag until you use them. Installs on the engine like world.js. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else factory(root.Engine);
})(this, function (E) {
  var I = E._i;
  // kind: 'stat' adds to a player field, 'bag' goes into s.player.bag until used
  // v5.7: prices grow with your level (shopMult), and the strongest items have purchase limits.
  // limit: { n, h } means at most n bought in any h hours. scale 0.5 means the price grows half as fast.
  var ITEMS = [
    { id: 'potion', name: 'Health Potion', icon: 'health-potion', color: '#ff6a8a', price: 10, kind: 'stat', field: 'potions', desc: 'Heals 45% HP in battle and cures burn and poison.' },
    { id: 'tonic', name: 'Cleansing Tonic', icon: 'magic-potion', color: '#9fe8b0', price: 15, kind: 'stat', field: 'tonics', desc: 'Cures every status in battle, freeze and shock too.' },
    { id: 'energy_s', name: 'Energy Draught', icon: 'round-potion', color: '#7fd4ff', price: 45, kind: 'bag', limit: { n: 3, h: 24 }, desc: 'Restores 20 energy.' },
    { id: 'energy_l', name: 'Energy Elixir', icon: 'energy-tank', color: '#3fb8ff', price: 120, kind: 'bag', limit: { n: 1, h: 24 }, desc: 'Restores 50 energy.' },
    { id: 'seals', name: 'Binding Seals \u00D73', pic: 'ui/seal.webp', icon: 'magic-portal', color: '#b07cff', price: 55, kind: 'stat', field: 'seals', n: 3, limit: { n: 4, h: 24 }, desc: 'Throw one at a weakened wild Mythos to catch it.' },
    { id: 'shards', name: 'Forge Shards \u00D75', pic: 'ui/cur_sh.webp', icon: 'crystal-shine', color: '#9fe8b0', price: 80, kind: 'stat', field: 'shards', n: 5, limit: { n: 3, h: 24 }, desc: 'Used to upgrade your gear.' },
    { id: 'shield', name: 'Streak Shield', icon: 'checked-shield', color: '#ffd36a', price: 220, kind: 'stat', field: 'shields', max: 2, limit: { n: 1, h: 72 }, desc: 'Saves your streak once if you miss a day. You can hold 2.' },
    { id: 'ward', name: 'Ward Incense', icon: 'sun', color: '#fff1a6', price: 25, scale: 0.5, kind: 'bag', desc: 'On the map: no wild fights for your next 40 steps.' },
    { id: 'lure', name: 'Lure Incense', icon: 'fire', color: '#ff9a4a', price: 25, scale: 0.5, kind: 'bag', desc: 'On the map: far more wild Mythos for your next 12 steps.' },
    { id: 'charm', name: 'Bond Charm', icon: 'hearts', color: '#ff8ac8', price: 60, kind: 'bag', limit: { n: 1, h: 24 }, desc: 'One extra bond session with a Mythos today.' },
    { id: 'crate', name: 'Mystery Gear Crate', icon: 'open-treasure-chest', color: '#ffb35c', price: 150, kind: 'crate', limit: { n: 2, h: 24 }, desc: 'A sealed crate of gear for your level: always Rare or better, 25% Epic, 4% Legendary.' },
    { id: 'tome', name: 'Tome of Insight', icon: 'open-book', color: '#c9a6ff', price: 220, kind: 'bag', limit: { n: 1, h: 24 }, desc: 'Grants XP worth a quarter of your current level.' }
  ];
  function item(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }
  function bag(s) { if (!s.player.bag || typeof s.player.bag !== 'object') s.player.bag = {}; return s.player.bag; }
  function owned(s, id) {
    var it = item(id); if (!it || it.kind === 'crate') return 0;
    return it.kind === 'bag' ? (bag(s)[id] || 0) : (s.player[it.field] || 0);
  }
  function mult(s) { var L = Math.max(1, I.plv(s)); return E.shopMult ? E.shopMult(L) : 1 + (L - 1) / 20; }
  function price(s, it) {
    var d = E.jobPerk ? E.jobPerk(s, 'shopDisc') : 0, m = 1 + (mult(s) - 1) * (it.scale == null ? 1 : it.scale);
    return Math.max(1, Math.round(it.price * m * (1 - d / 100) * (E.breakPriceMult ? E.breakPriceMult(s) : 1)));
  }
  // v5.7: one Deal of the Day, 40% off, picked from the day key so it is the same all day
  function dealId(s) {
    var k = E.dayKey ? E.dayKey() : '', h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0;
    var pool = ITEMS.filter(function (x) { return x.id !== 'potion' && x.id !== 'tonic'; });
    return pool[Math.abs(h) % pool.length].id;
  }
  var price0 = price;
  price = function (s, it) { var v = price0(s, it); return it.id === dealId(s) ? Math.max(1, Math.round(v * 0.6)) : v; };
  E.shopDeal = dealId;
  E.shopPrice = price;
  // purchase log for limited items: s.player.shopLog[id] = [times bought]
  function buyLog(s, id, now) {
    var p = s.player; if (!p.shopLog || typeof p.shopLog !== 'object') p.shopLog = {};
    var it = item(id), L = p.shopLog[id] || [];
    if (it && it.limit) { var cut = (now || Date.now()) - it.limit.h * 3600000; L = L.filter(function (t) { return t > cut; }); }
    p.shopLog[id] = L; return L;
  }
  /** { left, n, h, nextAt } for a limited item, or null when it has no limit. */
  function limitInfo(s, id, now) {
    var it = item(id); if (!it || !it.limit) return null;
    now = now || Date.now();
    var L = buyLog(s, id, now), left = Math.max(0, it.limit.n - L.length);
    return { left: left, n: it.limit.n, h: it.limit.h, nextAt: left > 0 ? 0 : Math.min.apply(null, L) + it.limit.h * 3600000 };
  }
  function buy(s, id, qty, now) {
    var it = item(id); if (!it) return { error: 'No such item.' };
    qty = Math.max(1, Math.min(20, qty | 0 || 1));
    var p = s.player; now = now || Date.now();
    if (it.max && (p[it.field] || 0) + qty > it.max) return { error: 'You can hold ' + it.max + ' at most.' };
    var li = limitInfo(s, id, now);
    if (li && li.left < qty) {
      if (!li.left) { var m = Math.max(1, Math.ceil((li.nextAt - now) / 60000)); return { error: 'You can buy ' + it.limit.n + ' every ' + it.limit.h + ' hours. Next one in ' + (m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm') + '.' }; }
      return { error: 'Only ' + li.left + ' more for now.' };
    }
    var cost = price(s, it) * qty;
    if (p.crystals < cost) return { error: 'Not enough crystals.' };
    if (it.kind === 'crate') {
      if ((s.inventory || []).length + qty > (E.MAX_INV || 40)) return { error: 'Your gear bag is full. Sell something first.' };
      p.crystals -= cost; var got = [];
      for (var c = 0; c < qty; c++) {
        var r = I.rng(), rar = r < 0.04 ? 'legendary' : r < 0.29 ? 'epic' : 'rare';
        var gi = I.makeItem(s, I.lootTier(I.plv(s)), rar); I.addItem(s, gi); got.push(gi);
      }
      if (it.limit) { var lg0 = buyLog(s, id, now); for (var k0 = 0; k0 < qty; k0++) lg0.push(now); }
      I.logMsg(s, 'Opened a Mystery Gear Crate: ' + got.map(function (g) { return g.name; }).join(', ') + '.');
      return { ok: true, cost: cost, have: 0, items: got };
    }
    p.crystals -= cost;
    if (it.kind === 'bag') bag(s)[id] = (bag(s)[id] || 0) + qty;
    else p[it.field] = (p[it.field] || 0) + (it.n || 1) * qty;
    if (it.limit) { var lg = buyLog(s, id, now); for (var k = 0; k < qty; k++) lg.push(now); }
    I.logMsg(s, 'Bought ' + (qty > 1 ? qty + ' \u00D7 ' : '') + it.name + ' for ' + cost + ' crystals.');
    return { ok: true, cost: cost, have: owned(s, id) };
  }
  function use(s, id) {
    var it = item(id); if (!it || it.kind !== 'bag') return { error: 'That item is used in battle.' };
    var b = bag(s), p = s.player;
    if (!(b[id] > 0)) return { error: 'You have none left.' };
    var msg;
    if (id === 'energy_s' || id === 'energy_l') {
      if (p.energy >= E.MAX_ENERGY) return { error: 'Your energy is already full.' };
      var add = Math.min(id === 'energy_s' ? 20 : 50, E.MAX_ENERGY - p.energy);
      p.energy += add; msg = '+' + add + ' energy';
    } else if (id === 'ward' || id === 'lure') {
      var w = E.worldEnsure(s);
      if (id === 'ward') { w.calm = Math.max(w.calm || 0, 40); w.lure = 0; msg = 'No wild fights for 40 steps'; }
      else { w.lure = 12; w.calm = 0; msg = 'Wild Mythos are drawn to you for 12 steps'; }
    } else if (id === 'charm') {
      E.bondPlaysLeft(s); s.bondDay.n -= 1; msg = 'One more bond session today (' + E.bondPlaysLeft(s) + ' left)';
    } else if (id === 'tome') {
      if (p.level >= E.MAX_PLAYER_LVL) return { error: 'You are already at the top level.' };
      var xp = Math.max(10, Math.round(E.xpNeeded(p.level) * 0.25)), ev = [];
      I.gainXp(s, xp, ev); msg = '+' + xp + ' XP'; b[id] -= 1;
      return { ok: true, msg: msg, events: ev, left: b[id] };
    }
    b[id] -= 1;
    return { ok: true, msg: msg, events: [], left: b[id] };
  }
  E.SHOP_ITEMS = ITEMS; E.shopLimit = limitInfo; E.shopItem = item;
  // the old Supplies buttons go through the shop too, so they share its prices
  E.buyPotion = function (s) { return !buy(s, 'potion', 1).error; };
  E.buyTonic = function (s) { return !buy(s, 'tonic', 1).error; };
  E.potionPrice = function (s) { return price(s, item('potion')); };
  E.tonicPrice = function (s) { return price(s, item('tonic')); };
  E.shopOwned = owned; E.shopBuy = buy; E.shopUse = use; E.shopBag = bag;
  return E;
});
