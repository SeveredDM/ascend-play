/* Ascend v7.8.1: the generated world map. Each save has its own seed. Regions, their levels, Mythos, towns, Gates,
   lairs, story places and secret places stay exactly where they are; the land inside each region (woods, clearings,
   trails, tall grass, ponds, ridges, islands and bridges) is grown from the seed. Every place keeps the way it is
   reached: open places stay open, and places behind water or a ridge still need Ice Path or Shade Walk.
   Seed 0 means the hand-made map. Original game design for Ascend. */
(function (root) {
  'use strict';
  var WALK = { '.': 1, g: 1, '=': 1, b: 1, '|': 1, H: 1 };
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash3(x, y, s) { var h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, c, s) {
    var gx = Math.floor(x / c), gy = Math.floor(y / c), fx = x / c - gx, fy = y / c - gy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hash3(gx, gy, s), b = hash3(gx + 1, gy, s), cc = hash3(gx, gy + 1, s), d = hash3(gx + 1, gy + 1, s);
    return a + (b - a) * fx + (cc + (d - cc) * fx - a - (b - a) * fx) * fy;
  }
  function fbm(x, y, s) {
    var wx = x + (vnoise(x, y, 23, s + 7) - 0.5) * 14, wy = y + (vnoise(x, y, 23, s + 9) - 0.5) * 14;
    return vnoise(wx, wy, 19, s) * 0.55 + vnoise(wx, wy, 9, s + 1) * 0.3 + vnoise(wx, wy, 4, s + 2) * 0.15;
  }
  // binary heap for A*
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (key, val) { var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val); while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; };
  Heap.prototype.pop = function () {
    var k = this.k, v = this.v, top = v[0], lk = k.pop(), lv = v.pop(), n = k.length; if (!n) return top;
    var i = 0; while (true) { var l = 2 * i + 1, r = l + 1, m = i; var mk = lk; if (l < n && k[l] < mk) { m = l; mk = k[l]; } if (r < n && k[r] < mk) { m = r; } if (m === i) break; k[i] = k[m]; v[i] = v[m]; i = m; }
    k[i] = lk; v[i] = lv; return top;
  };

  /** Reach classes from the start: 0 on foot, 1 needs Ice Path, 2 needs Shade Walk, 3 needs both, 9 never. */
  function reach(W, rows) {
    var C = W.cols, R = W.rows, out = [];
    for (var mode = 0; mode < 4; mode++) {
      var ice = mode & 1, shade = mode & 2, seen = new Uint8Array(C * R), q = new Int32Array(C * R), h = 0, t = 0, s0 = W.start.x + W.start.y * C;
      seen[s0] = 1; q[t++] = s0;
      while (h < t) {
        var i = q[h++], x = i % C, y = (i - x) / C;
        for (var d = 0; d < 4; d++) {
          var nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= C || ny >= R) continue;
          var j = nx + ny * C; if (seen[j]) continue;
          var ch = rows[ny].charAt(nx);
          if (!(WALK[ch] || (ch === '~' && ice) || (ch === '^' && shade))) continue;
          seen[j] = 1; q[t++] = j;
        }
      }
      out.push(seen);
    }
    return out;
  }
  function classAt(W, rc, x, y) {
    var C = W.cols, i = x + y * C, near = [i, i + 1, i - 1, i + C, i - C];
    for (var m = 0; m < 4; m++) for (var k = 0; k < near.length; k++) if (rc[m][near[k]]) return m;
    return 9;
  }
  function fixedPoints(W) {
    var p = [];
    (W.marks || []).forEach(function (m) { p.push({ x: m.x, y: m.y, imp: 1 }); });
    (W.pois || []).forEach(function (q) { if (q.kind !== 'chest' || q.fixed) p.push({ x: q.x, y: q.y, imp: q.kind === 'shrine' ? 1 : 0 }); });
    Object.keys(W.lairs || {}).forEach(function (k) { var L = W.lairs[k]; p.push({ x: L.x, y: L.y, imp: 1 }); });
    if (W.vaultSpot) p.push({ x: W.vaultSpot.x, y: W.vaultSpot.y, imp: 0 });
    (W.checkpoints || []).forEach(function (c) { p.push({ x: c.x, y: c.y, imp: 1 }); });
    (W.towns || []).forEach(function (t) { t.exits.forEach(function (e) { p.push({ x: e.wx, y: e.wy, imp: 1, exit: 1 }); }); });
    p.push({ x: W.start.x, y: W.start.y, imp: 1 });
    return p;
  }

  function genRegion(W, grid, base, reg, seed, pts, cls) {
    var C = W.cols, x0 = reg.x0, y0 = reg.y0, x1 = reg.x1, y1 = reg.y1, MG = 4;
    var rnd = mulberry(seed * 31 + reg.id * 977 + 13), s = (seed * 131 + reg.id * 17) | 0;
    var ix0 = x0 + MG, iy0 = y0 + MG, ix1 = x1 - MG, iy1 = y1 - MG;
    var ww = ix1 - ix0 + 1, hh = iy1 - iy0 + 1, N = ww * hh;
    var keep = new Uint8Array(N); // 1 = keep the hand-made tile here (towns)
    var forb = new Uint8Array(N); // 1 = paths may not cross (gated pockets)
    function L(x, y) { return (x - ix0) + (y - iy0) * ww; }
    function inI(x, y) { return x >= ix0 && y >= iy0 && x <= ix1 && y <= iy1; }
    (W.towns || []).forEach(function (t) {
      for (var y = t.y - 2; y <= t.y + t.h + 1; y++) for (var x = t.x - 2; x <= t.x + t.w + 1; x++) if (inI(x, y)) keep[L(x, y)] = 1;
    });
    // what this region is made of
    var cnt = { '#': 0, M: 0, W: 0 }, tot = 0, zs = {}, zid = new Int16Array(N);
    for (var y = iy0; y <= iy1; y++) for (var x = ix0; x <= ix1; x++) { var ch0 = base[y].charAt(x); tot++; if (cnt[ch0] !== undefined) cnt[ch0]++; }
    var blk = cnt.W > cnt['#'] && cnt.W > cnt.M ? 'W' : cnt.M > cnt['#'] ? 'M' : '#';
    // each Mythos area (zone) keeps about as much open land and tall grass as the hand-made one had
    for (y = iy0; y <= iy1; y++) for (x = ix0; x <= ix1; x++) {
      var ch = base[y].charAt(x), z = (W._baseReg || W.reg)[y].charCodeAt(x) - 65; zid[L(x, y)] = z;
      var Z = zs[z] || (zs[z] = { tot: 0, walk: 0, g: 0, d: 0, nv: [], gv: [] }); Z.tot++;
      if (WALK[ch] || ((ch === '~' || ch === '^') && blk !== 'W')) Z.walk++;
      if (ch === 'g') Z.g++; if (ch === '.') Z.d++;
    }
    Object.keys(zs).forEach(function (k) { var Z = zs[k]; Z.frac = Math.max(0.12, Math.min(0.7, Z.walk / Math.max(1, Z.tot))); Z.gfrac = Math.max(0.15, Math.min(0.7, Z.g / Math.max(1, Z.g + Z.d))); });
    // grow the land: clearings where the noise is high
    var nv = new Float32Array(N);
    for (var j = 0; j < N; j++) { var xx = ix0 + j % ww, yy = iy0 + ((j / ww) | 0); nv[j] = fbm(xx, yy, s); zs[zid[j]].nv.push(nv[j]); }
    Object.keys(zs).forEach(function (k) { var Z = zs[k]; Z.nv.sort(function (a, b) { return a - b; }); Z.th = Z.nv[Math.floor(Z.nv.length * (1 - Math.min(0.85, Z.frac * 1.05)))]; Z.nv = null; });
    var cell = new Array(N);
    for (j = 0; j < N; j++) {
      var gx = ix0 + j % ww, gy = iy0 + ((j / ww) | 0);
      cell[j] = keep[j] ? base[gy].charAt(gx) : (nv[j] > zs[zid[j]].th ? '.' : blk);
    }
    // smooth the outlines so clearings and islands have soft, rounded shores
    for (var pass = 0; pass < 2; pass++) {
      var nx3 = cell.slice();
      for (j = 0; j < N; j++) {
        if (keep[j]) continue;
        var px3 = j % ww, py3 = (j / ww) | 0, open = 0, all = 0;
        for (var oy3 = -1; oy3 <= 1; oy3++) for (var ox3 = -1; ox3 <= 1; ox3++) { var X4 = px3 + ox3, Y4 = py3 + oy3; if (X4 < 0 || Y4 < 0 || X4 >= ww || Y4 >= hh) continue; all++; if (cell[X4 + Y4 * ww] === '.') open++; }
        nx3[j] = open * 2 > all ? '.' : open * 2 < all ? blk : cell[j];
      }
      cell = nx3;
    }
    // places: gated ones get a pocket ringed with water or ridges, open ones a small clearing
    var nodes = [];
    pts.forEach(function (p, pi) {
      if (!inI(p.x, p.y) || keep[L(p.x, p.y)]) { if (p.x >= x0 && p.y >= y0 && p.x <= x1 && p.y <= y1 && inI(p.x, p.y)) nodes.push({ x: p.x, y: p.y, imp: p.imp }); return; }
      var c = cls[pi];
      if (c === 1 || c === 2 || c === 3) {
        var fits = true;
        for (var fy = -4; fy <= 4 && fits; fy++) for (var fx = -4; fx <= 4; fx++) if (!inI(p.x + fx, p.y + fy) || keep[L(p.x + fx, p.y + fy)]) { fits = false; break; }
        if (!fits) { // too close to a border or a town: keep the hand-made land around it as it is
          for (var ky = -6; ky <= 6; ky++) for (var kx = -6; kx <= 6; kx++) { var KX = p.x + kx, KY = p.y + ky; if (!inI(KX, KY)) continue; var kk = L(KX, KY); keep[kk] = 1; cell[kk] = base[KY].charAt(KX); forb[kk] = 1; }
          for (ky = -6; ky <= 6; ky++) for (kx = -6; kx <= 6; kx++) { if (Math.max(Math.abs(kx), Math.abs(ky)) !== 6) continue; KX = p.x + kx; KY = p.y + ky; if (inI(KX, KY) && WALK[base[KY].charAt(KX)]) { forb[L(KX, KY)] = 0; nodes.push({ x: KX, y: KY, imp: 0 }); } }
          return;
        }
        var ring = c === 2 ? '^' : '~';
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var X = p.x + dx, Y = p.y + dy; if (!inI(X, Y) || keep[L(X, Y)]) continue;
          var r = Math.max(Math.abs(dx), Math.abs(dy)), k = L(X, Y);
          if (r <= 2) { cell[k] = '.'; forb[k] = 1; }
          else if (r === 3) { cell[k] = (c === 3 && (dx + dy) % 2) ? '^' : ring; forb[k] = 1; }
          else if (cell[k] === blk) cell[k] = '.';
        }
        // the way in starts just outside the ring, on the side facing the middle of the region
        var cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1, ox = p.x + (cx > p.x ? 4 : -4), oy = p.y;
        if (Math.abs(cy - p.y) > Math.abs(cx - p.x)) { ox = p.x; oy = p.y + (cy > p.y ? 4 : -4); }
        if (inI(ox, oy)) nodes.push({ x: ox, y: oy, imp: 0 });
      } else {
        var cr = 2 + (hash3(p.x, p.y, s + 3) < 0.5 ? 1 : 0);
        for (var ey = -cr; ey <= cr; ey++) for (var ex = -cr; ex <= cr; ex++) { var X2 = p.x + ex, Y2 = p.y + ey; if (ex * ex + ey * ey > cr * cr + 1 - hash3(X2, Y2, s + 4) * 2) continue; if (inI(X2, Y2) && !keep[L(X2, Y2)] && !forb[L(X2, Y2)] && cell[L(X2, Y2)] === blk) cell[L(X2, Y2)] = '.'; }
        if (inI(p.x, p.y) && !keep[L(p.x, p.y)]) cell[L(p.x, p.y)] = '.';
        nodes.push({ x: p.x, y: p.y, imp: p.imp });
      }
    });
    // the border band keeps the hand-made land, so every crossing into the next region still lines up
    var runs = function (fixedA, isRow, from, to, ox, oy) {
      var inRun = false, st = 0;
      for (var v = from; v <= to + 1; v++) {
        var x = isRow ? v : fixedA, y = isRow ? fixedA : v;
        var ok = v <= to && WALK[base[y + oy].charAt(x + ox)] === 1;
        if (ok && !inRun) { inRun = true; st = v; }
        if (!ok && inRun) { inRun = false; var m = (st + v - 1) >> 1; var nx = isRow ? m : fixedA, ny = isRow ? fixedA : m; if (!keep[L(nx, ny)]) { cell[L(nx, ny)] = '.'; nodes.push({ x: nx, y: ny, imp: 0, band: 1 }); } }
      }
    };
    runs(iy0, true, ix0, ix1, 0, -1); runs(iy1, true, ix0, ix1, 0, 1); runs(ix0, false, iy0, iy1, -1, 0); runs(ix1, false, iy0, iy1, 1, 0);
    // big clearings get a way in too, so no open land is left out of reach
    var lab = new Int32Array(N), nl = 0;
    for (j = 0; j < N; j++) {
      if (lab[j] || cell[j] !== '.' || forb[j] || keep[j]) continue;
      nl++; var q = [j], sz = 0, bx = 0, by = 0; lab[j] = nl;
      while (q.length) {
        var i2 = q.pop(); sz++; var ax = i2 % ww, ay = (i2 / ww) | 0; bx += ax; by += ay;
        if (ax > 0 && !lab[i2 - 1] && cell[i2 - 1] === '.' && !forb[i2 - 1]) { lab[i2 - 1] = nl; q.push(i2 - 1); }
        if (ax < ww - 1 && !lab[i2 + 1] && cell[i2 + 1] === '.' && !forb[i2 + 1]) { lab[i2 + 1] = nl; q.push(i2 + 1); }
        if (ay > 0 && !lab[i2 - ww] && cell[i2 - ww] === '.' && !forb[i2 - ww]) { lab[i2 - ww] = nl; q.push(i2 - ww); }
        if (ay < hh - 1 && !lab[i2 + ww] && cell[i2 + ww] === '.' && !forb[i2 + ww]) { lab[i2 + ww] = nl; q.push(i2 + ww); }
      }
      if (sz >= (blk === 'W' ? 24 : 60)) nodes.push({ x: ix0 + Math.round(bx / sz), y: iy0 + Math.round(by / sz), imp: 0, blob: nl });
    }
    nodes = nodes.filter(function (n) { var k = L(n.x, n.y); return !forb[k] || cell[k] !== blk; });
    // join every place with winding paths: a spanning tree plus a few loops
    var nN = nodes.length; if (nN < 2) return cell2grid();
    var inT = new Uint8Array(nN), best = new Float64Array(nN), from = new Int32Array(nN), edges = [];
    for (var a = 0; a < nN; a++) { best[a] = 1e9; from[a] = -1; }
    best[0] = 0;
    for (var it = 0; it < nN; it++) {
      var u = -1; for (a = 0; a < nN; a++) if (!inT[a] && (u < 0 || best[a] < best[u])) u = a;
      inT[u] = 1; if (from[u] >= 0) edges.push([from[u], u]);
      for (a = 0; a < nN; a++) if (!inT[a]) { var dd = Math.abs(nodes[a].x - nodes[u].x) + Math.abs(nodes[a].y - nodes[u].y); if (dd < best[a]) { best[a] = dd; from[a] = u; } }
    }
    for (a = 0; a < nN; a++) if (rnd() < 0.35) {
      var bb = -1, bd = 1e9; for (var b2 = 0; b2 < nN; b2++) { if (b2 === a) continue; var d2 = Math.abs(nodes[a].x - nodes[b2].x) + Math.abs(nodes[a].y - nodes[b2].y); if (d2 < bd && d2 > 6 && !edges.some(function (e) { return (e[0] === a && e[1] === b2) || (e[0] === b2 && e[1] === a); })) { bd = d2; bb = b2; } }
      if (bb >= 0 && bd < 85) edges.push([a, bb]);
    }
    var e2 = [];
    edges.forEach(function (e) {
      var A = nodes[e[0]], B = nodes[e[1]], dx = B.x - A.x, dy = B.y - A.y, len = Math.abs(dx) + Math.abs(dy);
      if (len < 18) { e2.push(e); return; }
      var off = (rnd() - 0.5) * 0.6 * len, mx = Math.round((A.x + B.x) / 2 - dy / len * off), my = Math.round((A.y + B.y) / 2 + dx / len * off);
      mx = Math.max(ix0 + 1, Math.min(ix1 - 1, mx)); my = Math.max(iy0 + 1, Math.min(iy1 - 1, my));
      if (forb[L(mx, my)] || keep[L(mx, my)]) { e2.push(e); return; }
      nodes.push({ x: mx, y: my, imp: A.imp && B.imp, way: 1 }); var wi = nodes.length - 1; e2.push([e[0], wi]); e2.push([wi, e[1]]);
    });
    edges = e2;
    var gcost = new Float32Array(N); for (j = 0; j < N; j++) { var gx2 = ix0 + j % ww, gy2 = iy0 + ((j / ww) | 0); gcost[j] = vnoise(gx2, gy2, 6, s + 33) * 0.7 + vnoise(gx2, gy2, 2.5, s + 34) * 0.3; }
    var path = new Uint8Array(N);
    var gs = new Float32Array(N), cf = new Int32Array(N), stamp = new Int32Array(N), run = 0;
    edges.forEach(function (e) {
      var A = nodes[e[0]], B = nodes[e[1]], sA = L(A.x, A.y), sB = L(B.x, B.y), imp = A.imp && B.imp;
      run++; var hp = new Heap(); gs[sA] = 0; cf[sA] = -1; stamp[sA] = run; hp.push(0, sA); var found = false, guard = 0;
      while (hp.k.length && guard++ < 60000) {
        var cur = hp.pop(); if (cur === sB) { found = true; break; }
        var cx2 = cur % ww, cy2 = (cur / ww) | 0;
        for (var d = 0; d < 4; d++) {
          var nx2 = cx2 + (d === 0 ? 1 : d === 1 ? -1 : 0), ny2 = cy2 + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx2 < 0 || ny2 < 0 || nx2 >= ww || ny2 >= hh) continue;
          var nj = nx2 + ny2 * ww; if ((forb[nj] && nj !== sB) || (keep[nj] && nj !== sB && !WALK[cell[nj]])) continue;
          var cc = cell[nj], step = path[nj] ? 0.6 : (cc === blk ? (blk === 'W' ? 7 : 1.6) + gcost[nj] * 4 : WALK[cc] ? 1 + gcost[nj] * 1.2 : 3);
          var g = gs[cur] + step;
          if (stamp[nj] !== run || g < gs[nj]) { stamp[nj] = run; gs[nj] = g; cf[nj] = cur; hp.push(g + Math.abs(nx2 - (sB % ww)) + Math.abs(ny2 - ((sB / ww) | 0)), nj); }
        }
      }
      if (!found) return;
      for (var c3 = sB; c3 >= 0; c3 = cf[c3]) {
        if (keep[c3]) continue;
        var was = cell[c3];
        if (was === blk && blk === 'W') cell[c3] = 'b';
        else if (cell[c3] !== 'b') cell[c3] = imp ? '=' : (cell[c3] === '=' ? '=' : '.');
        path[c3] = 1;
        if (blk !== 'W' && cell[c3] !== 'b') { // room either side of a path through the woods, wider in places
          var px = c3 % ww, py = (c3 / ww) | 0, rr = vnoise(px, py, 9, s + 5) > 0.55 ? 2 : 1;
          for (var oy = -rr; oy <= rr; oy++) for (var ox = -rr; ox <= rr; ox++) {
            var qx = px + ox, qy = py + oy; if (qx < 0 || qy < 0 || qx >= ww || qy >= hh) continue;
            if (ox * ox + oy * oy > rr * rr + (hash3(qx, qy, s + 6) < 0.4 ? 1 : 0)) continue;
            var sj = qx + qy * ww; if (!forb[sj] && !keep[sj] && cell[sj] === blk) cell[sj] = '.';
          }
        }
      }
    });
    if (blk === 'W') { // shallow water around every island
      var rim = [];
      for (j = 0; j < N; j++) {
        if (cell[j] !== 'W' || forb[j] || keep[j]) continue;
        var rx = j % ww, ry = (j / ww) | 0, land = false;
        for (var q2 = 0; q2 < 4 && !land; q2++) { var ax2 = rx + (q2 === 0 ? 1 : q2 === 1 ? -1 : 0), ay2 = ry + (q2 === 2 ? 1 : q2 === 3 ? -1 : 0); if (ax2 >= 0 && ay2 >= 0 && ax2 < ww && ay2 < hh) { var cq = cell[ax2 + ay2 * ww]; if (cq === '.' || cq === 'g' || cq === '=') land = true; } }
        if (land) rim.push(j);
      }
      rim.forEach(function (j) { cell[j] = '~'; });
    }
    // tall grass, ponds and ridges, never on a path or right beside a place
    var nearPlace = new Uint8Array(N);
    nodes.forEach(function (n) { for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var X = n.x + dx, Y = n.y + dy; if (inI(X, Y)) nearPlace[L(X, Y)] = 1; } });
    for (j = 0; j < N; j++) if (cell[j] === '.' && !path[j] && !forb[j] && !keep[j]) zs[zid[j]].gv.push(vnoise(ix0 + j % ww, iy0 + ((j / ww) | 0), 6, s + 41) * 0.9 + hash3(j, 3, s) * 0.1);
    Object.keys(zs).forEach(function (k) { var Z = zs[k]; Z.gv.sort(function (a, b) { return a - b; }); Z.gth = Z.gv.length ? Z.gv[Math.floor(Z.gv.length * (1 - Z.gfrac))] : 2; Z.gv = null; });
    for (j = 0; j < N; j++) {
      if (cell[j] !== '.' || path[j] || forb[j] || keep[j]) continue;
      var X3 = ix0 + j % ww, Y3 = iy0 + ((j / ww) | 0);
      var gv = vnoise(X3, Y3, 6, s + 41) * 0.9 + hash3(j, 3, s) * 0.1;
      if (gv > zs[zid[j]].gth) cell[j] = 'g';
      if (nearPlace[j]) continue;
      var pv = vnoise(X3, Y3, 11, s + 51), rv = vnoise(X3, Y3, 8, s + 61);
      if (pv > 0.86 && !pathNear(j, 1)) cell[j] = '~';
      else if (rv > 0.9 && blk !== 'W' && !pathNear(j, 1)) cell[j] = '^';
    }
    // open ground around each town, with a ragged edge, so the town sits in its land instead of against tall grass or woods
    (W.towns || []).forEach(function (t) {
      for (var y = t.y - 7; y <= t.y + t.h + 6; y++) for (var x = t.x - 7; x <= t.x + t.w + 6; x++) {
        if (!inI(x, y)) continue; var k = L(x, y); if (keep[k] || forb[k] || path[k]) continue;
        var dx = Math.max(t.x - x, 0, x - (t.x + t.w - 1)), dy = Math.max(t.y - y, 0, y - (t.y + t.h - 1)), d = Math.max(dx, dy);
        if (d <= 3 + Math.floor(vnoise(x, y, 4, s + 71) * 4) && (cell[k] === 'g' || (cell[k] === blk && blk !== 'W'))) cell[k] = '.';
      }
    });
    function pathNear(j, r) { var px = j % ww, py = (j / ww) | 0; for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var X = px + dx, Y = py + dy; if (X >= 0 && Y >= 0 && X < ww && Y < hh && path[X + Y * ww]) return true; } return false; }
    return cell2grid();
    function cell2grid() {
      for (var y = iy0; y <= iy1; y++) { var row = grid[y]; for (var x = ix0; x <= ix1; x++) row[x] = cell[L(x, y)]; }
      ragged();
      return nodes.length;
    }
    // the hand-made strip along the region's edge is kept so roads still meet; its inner side is made ragged so it
    // does not show as a ruled line: some of the strip opens up beside open land (opening never cuts a way off)
    function ragged() {
      if (blk === 'W') return;
      var OPEN = { '.': 1, g: 1 };
      var nearPt = function (x, y) { for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i].x - x) <= 6 && Math.abs(pts[i].y - y) <= 6) return true; return false; };
      var nearTown = function (x, y) { var ts = W.towns || []; for (var i = 0; i < ts.length; i++) { var t = ts[i]; if (x >= t.x - 4 && x <= t.x + t.w + 3 && y >= t.y - 4 && y <= t.y + t.h + 3) return true; } return false; };
      var pathy = function (x, y) { for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var r = grid[y + dy]; var c = r && r[x + dx]; if (c === '=' || c === 'b' || c === '|' || c === 'H') return true; } return false; };
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (dir) { // inward direction from each side
        var horiz = dir[0] === 0, len = horiz ? (x1 - x0 + 1) : (y1 - y0 + 1);
        for (var i = 0; i < len; i++) {
          var e = 2 + Math.round(vnoise(i, dir[0] * 3 + dir[1], 9, s + 91) * 2.4 + (vnoise(i, dir[0] * 5 + dir[1], 3, s + 93) - 0.5) * 1.2); // where this line's edge should be
          var px = horiz ? x0 + i : (dir[0] > 0 ? x0 : x1), py = horiz ? (dir[1] > 0 ? y0 : y1) : y0 + i;
          var ix = px + dir[0] * MG, iy = py + dir[1] * MG; // first tile inside
          if (ix < x0 || ix > x1 || iy < y0 || iy > y1) continue;
          var inner = grid[iy][ix];
          for (var d = 2; d < MG; d++) {
            var X = px + dir[0] * d, Y = py + dir[1] * d; if (X < x0 + 2 || X > x1 - 2 || Y < y0 + 2 || Y > y1 - 2) continue;
            if (nearPt(X, Y) || nearTown(X, Y) || pathy(X, Y)) continue;
            var c = grid[Y][X];
            if (d < MG && d >= e && c === blk && OPEN[inner]) grid[Y][X] = inner;          // strip opens up
          }
        }
      });
    }
  }

  function pickSpots(W, rows, rc, reg, seed, n, minD, avoid) {
    var rnd = mulberry(seed * 7 + reg.id * 101 + 5), C = W.cols, cand = [];
    for (var y = reg.y0 + 2; y <= reg.y1 - 2; y++) for (var x = reg.x0 + 2; x <= reg.x1 - 2; x++) {
      var ch = rows[y].charAt(x); if (ch !== '.' && ch !== 'g') continue;
      if (!rc[0][x + y * C] || avoid[x + ',' + y]) continue;
      cand.push(x, y);
    }
    var out = [], pts = [], tries = 0, M = cand.length / 2;
    while (out.length < n * 2 && tries++ < n * 40 && M) {
      var k = Math.floor(rnd() * M) * 2, x2 = cand[k], y2 = cand[k + 1];
      if (pts.some(function (p) { return Math.abs(p[0] - x2) + Math.abs(p[1] - y2) < minD; })) continue;
      pts.push([x2, y2]); out.push(x2, y2);
    }
    return { flat: out, pairs: pts };
  }

  /** Grow the whole map for one seed. base: the hand-made rows. Returns {tiles, spots, gateSites, tries, kept}. */
  // bend the straight walls along region edges: each row (or column) of a band across the edge slides a little,
  // by at most one tile from its neighbour so walls stay unbroken; nothing moves near a place or a town
  function generate(W, base, seed) {
    seed = seed | 0;
    var pts = fixedPoints(W), rc0 = reach(W, base), cls = pts.map(function (p) { return classAt(W, rc0, p.x, p.y); });
    var grid = base.map(function (r) { return r.split(''); });
    var regs = W.regions.filter(function (r) { return r.id && r.x1 > r.x0; }), tries = {}, kept = [];
    regs.forEach(function (r) { tries[r.id] = 0; genRegion(W, grid, base, r, seed, pts, cls); });
    var rows, rc, bad;
    for (var round = 0; round < 5; round++) {
      rows = grid.map(function (r) { return r.join(''); });
      rc = reach(W, rows); bad = {};
      pts.forEach(function (p, i) {
        var c = classAt(W, rc, p.x, p.y); if (c === cls[i]) return;
        var r = regs.filter(function (q) { return p.x >= q.x0 && p.x <= q.x1 && p.y >= q.y0 && p.y <= q.y1; })[0]; if (r) bad[r.id] = r;
      });
      var ids = Object.keys(bad); if (!ids.length) break;
      ids.forEach(function (id) {
        var r = bad[id]; tries[id]++;
        for (var y = r.y0; y <= r.y1; y++) for (var x = r.x0; x <= r.x1; x++) grid[y][x] = base[y].charAt(x);
        if (round < 4) genRegion(W, grid, base, r, seed + 7919 * tries[id], pts, cls); else kept.push(+id);
      });
    }
    rows = grid.map(function (r) { return r.join(''); }); rc = reach(W, rows);
    // wind the borders between areas and regions (labels only: no tile changes), never across a sea crossing
    // to another land and never near a place, so every Gate, town and place stays in its own area
    var B = W._baseReg || W.reg, C = W.cols, R = W.rows, sw = (seed * 97 + 5) | 0;
    // distance from every place and town, so the bend fades out near them and they stay in their own area
    var dist = new Int16Array(C * R).fill(-1), q = new Int32Array(C * R), qh = 0, qt = 0;
    function seedD(x, y) { if (x >= 0 && y >= 0 && x < C && y < R && dist[x + y * C] < 0) { dist[x + y * C] = 0; q[qt++] = x + y * C; } }
    pts.forEach(function (p) { seedD(p.x, p.y); });
    (W.towns || []).forEach(function (t) { for (var y = t.y - 3; y <= t.y + t.h + 2; y++) for (var x = t.x - 3; x <= t.x + t.w + 2; x++) seedD(x, y); });
    while (qh < qt) { var k0 = q[qh++], x0 = k0 % C, y0 = (k0 / C) | 0, d0 = dist[k0]; if (d0 >= 30) continue;
      if (x0 > 0 && dist[k0 - 1] < 0) { dist[k0 - 1] = d0 + 1; q[qt++] = k0 - 1; } if (x0 < C - 1 && dist[k0 + 1] < 0) { dist[k0 + 1] = d0 + 1; q[qt++] = k0 + 1; }
      if (y0 > 0 && dist[k0 - C] < 0) { dist[k0 - C] = d0 + 1; q[qt++] = k0 - C; } if (y0 < R - 1 && dist[k0 + C] < 0) { dist[k0 + C] = d0 + 1; q[qt++] = k0 + C; } }
    var zl = function (ch) { var z = W.zones[ch.charCodeAt(0) - 65]; return z ? (z.land || 0) : -1; };
    var reg = [];
    for (var y = 0; y < R; y++) {
      var row = B[y], out = row.split(''), ch2 = false;
      for (var x = 0; x < C; x++) {
        var dd = dist[x + y * C], f = dd < 0 ? 1 : Math.max(0, Math.min(1, (dd - 5) / 16)); if (f <= 0) continue;
        var dx = Math.round(f * ((vnoise(x, y, 40, sw) - 0.5) * 30 + (vnoise(x, y, 11, sw + 1) - 0.5) * 10 + (vnoise(x, y, 4, sw + 4) - 0.5) * 3)),
          dy = Math.round(f * ((vnoise(x, y, 40, sw + 2) - 0.5) * 30 + (vnoise(x, y, 11, sw + 3) - 0.5) * 10 + (vnoise(x, y, 4, sw + 5) - 0.5) * 3));
        var sx = Math.max(0, Math.min(C - 1, x + dx)), sy = Math.max(0, Math.min(R - 1, y + dy)), src = B[sy].charAt(sx), own = row.charAt(x);
        if (src === own || zl(own) < 0 || zl(src) < 0 || (zl(src) !== zl(own) && 'WM#'.indexOf(rows[y].charAt(x)) < 0)) continue; // between lands only tiles nobody can stand on (deep sea, cliffs, woods) change hands
        out[x] = src; ch2 = true;
      }
      reg.push(ch2 ? out.join('') : row);
    }
    // where a border bent, the land that changed hands takes on its new region's walls (deep water, cliffs or woods):
    // none of these can be walked on, so this changes the look of the edge and never where anyone can go
    var blkOf = {}; regs.forEach(function (r) { var cnt = { W: 0, M: 0, '#': 0 };
      for (var y = r.y0; y <= r.y1; y += 2) { var row = base[y]; for (var x = r.x0; x <= r.x1; x += 2) { var ch = row.charAt(x); if (cnt[ch] !== undefined) cnt[ch]++; } }
      blkOf[r.id] = cnt.W > cnt['#'] && cnt.W > cnt.M ? 'W' : cnt.M > cnt['#'] ? 'M' : '#'; });
    var zreg = function (ch) { var z = W.zones[ch.charCodeAt(0) - 65]; return z ? z.id : 0; };
    for (var y = 0; y < R; y++) {
      var nrow = reg[y], orow = B[y], trow = rows[y], arr = null;
      for (var x = 0; x < C; x++) {
        var nc = nrow.charAt(x), oc = orow.charAt(x); if (nc === oc) continue;
        var ro = zreg(oc), rn = zreg(nc); if (ro === rn || !blkOf[ro] || !blkOf[rn]) continue;
        var t = trow.charAt(x); if (t !== blkOf[ro] || blkOf[rn] === t) continue;
        if (!arr) arr = trow.split(''); arr[x] = blkOf[rn];
      }
      if (arr) rows[y] = arr.join('');
    }
    var avoid = {}; pts.forEach(function (p) { for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) avoid[(p.x + dx) + ',' + (p.y + dy)] = 1; });
    var spots = {}, gateSites = {};
    regs.forEach(function (r) {
      var nS = (W.spots[r.id] || []).length / 2 || 160, nG = (W.gateSites[r.id] || []).length || 6;
      spots[r.id] = pickSpots(W, rows, rc, r, seed, nS, 3, avoid).flat;
      var gsel = pickSpots(W, rows, rc, r, seed + 1, nG, 14, avoid).pairs;
      if (gsel.length < 3) gsel = (W.gateSites[r.id] || []).slice();
      gateSites[r.id] = gsel;
      if (spots[r.id].length < 40) spots[r.id] = (W.spots[r.id] || []).slice();
    });
    return { tiles: rows, reg: reg, spots: spots, gateSites: gateSites, tries: tries, kept: kept, classes: cls, reach: rc };
  }
  function newSeed() { return 1 + Math.floor(Math.random() * 2147483000); }
  root.WorldGen = { VERSION: 9, generate: generate, reach: reach, classAt: classAt, fixedPoints: fixedPoints, newSeed: newSeed };
  if (typeof module !== 'undefined') module.exports = root.WorldGen;
})(typeof window !== 'undefined' ? window : this);
