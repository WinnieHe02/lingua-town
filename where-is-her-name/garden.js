/* Where Is Her Name? — the garden
 * W.transform(form, parts) takes the points of a written name (page coords,
 * each with the moment it was written) and turns them into what the name means.
 * Layers: 0 moonlight · 1 stars · 2 moon · 3 ground · 4 grass · 5 flowers · 6 dew · 7 butterflies
 */
(function () {
  "use strict";
  var W = window.WIHN;
  var U = W.util;
  var G = W.geom;
  var rand = U.rand, clamp = U.clamp, lerp = U.lerp;
  var TAU = Math.PI * 2;
  var P = W.P, T = W.tone, Col = W.col;
  var INK = T("pomegranate", -0.5);   // particles leave the paper as ink

  /* ---------- shared helpers ---------- */

  W.groundY = function (x) {
    return G.ground - 6 - 4 * Math.sin(x * 0.0057 + 1.3) - 2.5 * Math.sin(x * 0.017 + 0.4);
  };
  // the band of sky above the garden band (stars, moon live here)
  function skyY(f) { return 14 + f * (G.top + G.height * 0.42 - 14); }
  function gx(nx) { return G.left + nx * G.width; }

  // spread-out places along the ground for plants
  var slots = null;
  function takeSlot() {
    if (!slots) {
      slots = [];
      var n = 18;
      for (var i = 0; i < n; i++) slots.push(0.06 + 0.88 * (i + 0.5) / n);
      for (var k = slots.length - 1; k > 0; k--) {
        var j = (Math.random() * (k + 1)) | 0, tmp = slots[k]; slots[k] = slots[j]; slots[j] = tmp;
      }
    }
    return (slots.length ? slots.pop() : rand(0.06, 0.94)) + rand(-0.012, 0.012);
  }

  var lightScale = W.reduceMotion ? 0.6 : 1; // shorter flights when motion is reduced

  /* ---------- the ground: appears with the first restored name ---------- */

  var ground = null;
  function ensureGround() {
    if (ground) return;
    ground = W.addGarden({
      kind: "ground", layer: 3,
      draw: function (g, t) {
        var a = U.smooth((t - this.born) / 3);
        var L = G.left - 20, R = G.right + 20;
        g.beginPath();
        g.moveTo(L, G.ground + 6);
        for (var x = L; x <= R; x += 12) g.lineTo(x, W.groundY(x));
        g.lineTo(R, G.ground + 6);
        g.closePath();
        var grd = g.createLinearGradient(0, G.ground - 18, 0, G.ground + 6);
        grd.addColorStop(0, Col("leaf", -0.82, 0.9 * a));
        grd.addColorStop(1, Col("leaf", -0.92, 0));
        g.fillStyle = grd;
        g.fill();
        g.beginPath();
        for (x = L; x <= R; x += 12) {
          if (x === L) g.moveTo(x, W.groundY(x)); else g.lineTo(x, W.groundY(x));
        }
        g.strokeStyle = Col("gold", 0, a * (0.08 + 0.14 * W.moonLight));
        g.lineWidth = 1;
        g.stroke();
      }
    });
  }

  /* ---------- particles in flight (shared by all forms) ----------
     each particle: x0,y0 start; delay; dur; target() -> [x,y];
     c1,c2 control points; optional spiral; colour; size; trail; onArrive */
  function Flight(ps, opts) {
    this.ps = ps;
    this.age = 0;
    this.blend = opts.blend || "source-over";
    ps.forEach(function (p) {
      p.x = p.x0; p.y = p.y0; p.px = p.x0; p.py = p.y0;
      p.ph = Math.random() * TAU;
      p.done = false; p.arrivedAt = -1;
      p.fade = p.fade || 0.5;
      p.ease = p.ease || U.easeInOut;
    });
  }
  Flight.prototype.update = function (dt, t) {
    this.age += dt;
    var alive = false;
    for (var i = 0; i < this.ps.length; i++) {
      var p = this.ps[i];
      if (p.done) continue;
      alive = true;
      var u = (this.age - p.delay) / p.dur;
      if (u < 0) continue;
      p.px = p.x; p.py = p.y;
      var tg = p.target();
      if (u >= 1) {
        p.x = tg[0]; p.y = tg[1];
        if (p.arrivedAt < 0) { p.arrivedAt = this.age; if (p.onArrive) p.onArrive(p); }
        if (this.age - p.arrivedAt > p.fade) p.done = true;
        continue;
      }
      var e = p.ease(u);
      var x = U.cubic(p.x0, p.c1[0], p.c2[0], tg[0], e);
      var y = U.cubic(p.y0, p.c1[1], p.c2[1], tg[1], e);
      if (p.spiral) {
        var R = p.spiral.r * Math.sin(Math.PI * Math.min(1, e * 1.15)) * (1 - e * 0.6);
        var an = p.spiral.w * e + p.ph;
        x += Math.cos(an) * R; y += Math.sin(an) * R * 0.7;
      }
      if (p.wobble) {
        var wv = Math.sin(Math.PI * e) * p.wobble;
        x += Math.sin(t * 2.1 + p.ph) * wv; y += Math.cos(t * 1.7 + p.ph) * wv * 0.6;
      }
      p.x = x; p.y = y;
    }
    return alive;
  };
  Flight.prototype.draw = function (g) {
    g.globalCompositeOperation = this.blend;
    for (var i = 0; i < this.ps.length; i++) {
      var p = this.ps[i];
      if (p.done) continue;
      var u = (this.age - p.delay) / p.dur;
      if (u < 0) continue;
      u = Math.min(1, u);
      var c = U.mixRGB(INK, p.color, U.smooth(u * 3.2));
      var r = lerp(0.9, p.size, U.smooth(u * 2.5));
      var a = 0.95;
      if (p.arrivedAt >= 0) {
        var k = (this.age - p.arrivedAt) / p.fade;
        a *= 1 - k; r *= 1 + k * 0.6;
      }
      if (p.trail && p.arrivedAt < 0) {
        var dx = p.x - p.px, dy = p.y - p.py;
        g.strokeStyle = U.rgba(c, a * 0.45);
        g.lineWidth = Math.max(0.6, r * 0.7);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(p.x - dx * 3.5, p.y - dy * 3.5);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
      W.dot(g, c, p.x, p.y, r * 2.4, a * 0.8);
    }
    g.globalCompositeOperation = "source-over";
  };

  // common particle setup: release in writing order
  function base(pt, i, spreadDelay) {
    return {
      x0: pt.x, y0: pt.y,
      delay: pt.delay
    };
  }

  /* =====================================================================
     TULIP — sparks rise, then sink into the soil; stems push up, leaves
     unfurl, and the cup of each tulip opens
     ===================================================================== */

  var TULIP_COLOURS = [
    { lo: T("pomegranate", -0.42), hi: T("pomegranate", 0.18) },
    { lo: T("pomegranate", -0.3), hi: T("pomegranate", 0.3) },
    { lo: T("pomegranate", -0.5), hi: T("pomegranate", 0.06) }
  ];

  function Tulip(nx, hue, hf) {
    this.kind = "tulip"; this.layer = 5;
    this.nx = nx; this.col = hue; this.hf = hf;
    this.lean = rand(-0.12, 0.12);
    this.leaves = [
      { side: -1, len: rand(0.42, 0.55), ang: rand(0.28, 0.42) },
      { side: 1, len: rand(0.34, 0.48), ang: rand(0.22, 0.36) }
    ];
    this.fed = 0; this.growStart = -1; this.glow = 0;
    this.anchors = [];
  }
  Tulip.prototype.feed = function () {
    if (this.growStart < 0) this.growStart = W.time;
    this.glow = Math.min(1, this.glow + 0.05);
  };
  Tulip.prototype.base = function () { var x = gx(this.nx); return [x, W.groundY(x)]; };
  Tulip.prototype.draw = function (g, t) {
    var b = this.base(), x = b[0], y = b[1];
    this.glow *= 0.985;
    if (this.glow > 0.01) W.dot(g, P.saffron, x, y - 2, 22, this.glow * 0.45);
    if (this.growStart < 0) return;
    var gr = clamp((t - this.growStart) / (4.8 * lightScale), 0, 1);
    var H = Math.min(G.height * this.hf, 200);
    var sp = U.easeOut(gr / 0.6);
    var sway = W.wind(t, x) * 0.06 * sp;
    var ang = this.lean + sway;
    var tipX = x + Math.sin(ang) * H * sp, tipY = y - Math.cos(ang) * H * sp;
    var cX = x + Math.sin(this.lean * 0.3) * H * 0.5 * sp, cY = y - H * 0.5 * sp;
    var anchors = [];

    // leaves
    var lg = U.easeOut((gr - 0.08) / 0.55);
    this.leaves.forEach(function (lf) {
      if (lg <= 0) return;
      var L = lf.len * H * lg;
      var a = lf.side * lf.ang + sway * 0.6;
      var tx = x + Math.sin(a) * L, ty = y - Math.cos(a) * L;
      var mx = (x + tx) / 2, my = (y + ty) / 2;
      var nxv = -(ty - y) / L, nyv = (tx - x) / L;
      var wdt = L * 0.17 * lf.side;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(mx + nxv * wdt, my + nyv * wdt, tx, ty);
      g.quadraticCurveTo(mx - nxv * wdt * 0.35, my - nyv * wdt * 0.35, x + 1, y);
      var grd = g.createLinearGradient(x, y, tx, ty);
      grd.addColorStop(0, Col("leaf", -0.45, 0.95));
      grd.addColorStop(1, Col("leaf", 0, 0.95));
      g.fillStyle = grd;
      g.fill();
      anchors.push([tx, ty]);
    });

    // stem
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(cX, cY, tipX, tipY);
    g.strokeStyle = Col("leaf", -0.1, 0.95);
    g.lineWidth = 2.4;
    g.lineCap = "round";
    g.stroke();

    // bloom
    var bl = U.easeOutBack((gr - 0.5) / 0.5);
    if (bl > 0) {
      var s = (H / 150) * bl;
      var hh = 32 * s, ww = 26 * s;
      g.save();
      g.translate(tipX, tipY);
      g.rotate(ang);
      W.dot(g, this.col.hi, 0, -hh * 0.5, hh * 1.7, 0.12 + 0.12 * W.moonLight);
      var lo = U.rgba(this.col.lo, 1), hi = U.rgba(this.col.hi, 1);
      // back petal
      g.beginPath();
      g.moveTo(-ww * 0.32, 0);
      g.bezierCurveTo(-ww * 0.46, -hh * 0.6, -ww * 0.16, -hh * 1.02, 0, -hh * 1.1);
      g.bezierCurveTo(ww * 0.16, -hh * 1.02, ww * 0.46, -hh * 0.6, ww * 0.32, 0);
      g.closePath();
      g.fillStyle = Col("pomegranate", -0.62, 1);
      g.fill();
      // two front petals, opening a little with the bloom
      var open = 0.85 + 0.15 * bl;
      for (var sd = -1; sd <= 1; sd += 2) {
        g.beginPath();
        g.moveTo(-sd * ww * 0.08, hh * 0.04);
        g.bezierCurveTo(sd * ww * 0.72 * open, hh * 0.02, sd * ww * 0.66 * open, -hh * 0.72, sd * ww * 0.36 * open, -hh);
        g.bezierCurveTo(sd * ww * 0.18, -hh * 0.72, sd * ww * 0.02, -hh * 0.42, -sd * ww * 0.12, -hh * 0.1);
        g.closePath();
        var pg = g.createLinearGradient(0, 0, 0, -hh);
        pg.addColorStop(0, lo);
        pg.addColorStop(1, hi);
        g.fillStyle = pg;
        g.fill();
      }
      // a soft sheen down the middle
      g.beginPath();
      g.moveTo(0, -hh * 0.05);
      g.quadraticCurveTo(ww * 0.06, -hh * 0.5, 0, -hh * 0.95);
      g.strokeStyle = Col("gold", 0.2, 0.35);
      g.lineWidth = 1.2 * s;
      g.stroke();
      g.restore();
      var c = Math.cos(ang), sn = Math.sin(ang);
      anchors.push([tipX + (ww * 0.4) * c + hh * 0.85 * sn, tipY + (ww * 0.4) * sn - hh * 0.85 * c]);
    }
    this.anchors = anchors;
  };

  function tulip(parts, frame, o) {
    var n = o.personal ? 1 : 3;
    var fl = [];
    for (var i = 0; i < n; i++) {
      fl.push(W.addGarden(new Tulip(takeSlot(), TULIP_COLOURS[i % 3], rand(0.36, 0.5))));
    }
    var ps = parts.map(function (pt, i) {
      var f = fl[i % n], b = f.base();
      var p = base(pt);
      p.target = function () { var q = f.base(); return [q[0], q[1] - 2]; };
      p.dur = rand(2.0, 2.9) * lightScale;
      p.c1 = [pt.x + rand(-50, 50), pt.y - rand(90, 180)];
      p.c2 = [b[0] + rand(-40, 40), b[1] - rand(140, 240)];
      p.color = U.mixRGB(f.col.hi, P.gold, 0.3);
      p.size = rand(1.1, 1.8);
      p.wobble = 10;
      p.onArrive = function () { f.feed(); };
      return p;
    });
    W.addFx(new Flight(ps, {}));
  }

  /* =====================================================================
     NARCISSUS — sparks spiral down like seeds; slender stems, then pale
     six-petalled flowers with golden cups, nodding to one side
     ===================================================================== */

  function Narcissus(nx, hf) {
    this.kind = "narcissus"; this.layer = 5;
    this.nx = nx; this.hf = hf;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.lean = rand(-0.08, 0.08);
    this.blades = [
      { a: rand(-0.3, -0.12), l: rand(0.55, 0.75) },
      { a: rand(0.08, 0.26), l: rand(0.5, 0.7) },
      { a: rand(-0.06, 0.06), l: rand(0.35, 0.5) }
    ];
    this.growStart = -1; this.glow = 0; this.anchors = [];
  }
  Narcissus.prototype.feed = Tulip.prototype.feed;
  Narcissus.prototype.base = Tulip.prototype.base;
  Narcissus.prototype.draw = function (g, t) {
    var b = this.base(), x = b[0], y = b[1];
    this.glow *= 0.985;
    if (this.glow > 0.01) W.dot(g, T("saffron", 0.4), x, y - 2, 20, this.glow * 0.4);
    if (this.growStart < 0) return;
    var gr = clamp((t - this.growStart) / (5.2 * lightScale), 0, 1);
    var H = Math.min(G.height * this.hf, 170);
    var sp = U.easeOut(gr / 0.65);
    var sway = W.wind(t, x + 40) * 0.05 * sp;
    var anchors = [];

    // thin blade leaves
    var lg = U.easeOut((gr - 0.05) / 0.6);
    this.blades.forEach(function (bl) {
      if (lg <= 0) return;
      var L = bl.l * H * lg, a = bl.a + sway * 0.8;
      var tx = x + Math.sin(a) * L, ty = y - Math.cos(a) * L;
      g.beginPath();
      g.moveTo(x - 1.6, y);
      g.quadraticCurveTo(x + Math.sin(a) * L * 0.5 - 1, y - Math.cos(a) * L * 0.55, tx, ty);
      g.quadraticCurveTo(x + Math.sin(a) * L * 0.5 + 1.5, y - Math.cos(a) * L * 0.5, x + 1.6, y);
      g.fillStyle = Col("leaf", -0.15, 0.92);
      g.fill();
      anchors.push([tx, ty]);
    });

    // stem, with a gentle bend at the neck
    var ang = this.lean + sway;
    var tipX = x + Math.sin(ang) * H * sp, tipY = y - Math.cos(ang) * H * sp;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.sin(ang * 0.4) * H * 0.5 * sp, y - H * 0.5 * sp, tipX, tipY);
    g.strokeStyle = Col("leaf", 0.08, 0.95);
    g.lineWidth = 1.8;
    g.lineCap = "round";
    g.stroke();

    var bl2 = U.easeOutBack((gr - 0.55) / 0.45);
    if (bl2 > 0) {
      var s = (H / 140) * bl2;
      var neck = 11 * s;
      var nAng = ang + this.dir * 1.0 + Math.sin(t * 0.8 + this.nx * 9) * 0.04;
      var hx = tipX + Math.sin(nAng) * neck, hy = tipY - Math.cos(nAng) * neck;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.lineTo(hx, hy);
      g.strokeStyle = Col("leaf", 0.08, 0.95);
      g.lineWidth = 1.4;
      g.stroke();
      W.dot(g, P.ivory, hx, hy, 30 * s, 0.14 + 0.14 * W.moonLight);
      g.save();
      g.translate(hx, hy);
      g.rotate(nAng + this.dir * 0.5);
      g.scale(0.68, 1); // three-quarter view
      var R = 17 * s;
      for (var k = 0; k < 6; k++) {
        var pa = k * TAU / 6 + 0.26;
        g.save();
        g.rotate(pa);
        g.beginPath();
        g.ellipse(0, -R * 0.58, R * 0.3, R * 0.58, 0, 0, TAU);
        var pg = g.createLinearGradient(0, 0, 0, -R * 1.1);
        pg.addColorStop(0, Col("ivory", -0.1, 0.97));
        pg.addColorStop(1, Col("ivory", 0, 0.97));
        g.fillStyle = pg;
        g.fill();
        g.restore();
      }
      // the golden cup (corona)
      g.beginPath();
      g.arc(0, 0, R * 0.34, 0, TAU);
      g.fillStyle = Col("saffron", 0, 1);
      g.fill();
      g.lineWidth = Math.max(0.8, R * 0.09);
      g.strokeStyle = Col("saffron", -0.3, 0.95);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, R * 0.13, 0, TAU);
      g.fillStyle = Col("saffron", -0.55, 0.8);
      g.fill();
      g.restore();
      anchors.push([hx + Math.cos(nAng) * R * 0.7, hy + Math.sin(nAng) * R * 0.7]);
    }
    this.anchors = anchors;
  };

  function narcissus(parts, frame, o) {
    var n = o.personal ? 1 : 3, fl = [];
    for (var i = 0; i < n; i++) fl.push(W.addGarden(new Narcissus(takeSlot(), rand(0.3, 0.44))));
    var ps = parts.map(function (pt, i) {
      var f = fl[i % n], b = f.base();
      var p = base(pt);
      p.target = function () { var q = f.base(); return [q[0], q[1] - 2]; };
      p.dur = rand(2.4, 3.2) * lightScale;
      p.c1 = [pt.x + rand(-30, 30), pt.y - rand(120, 200)];
      p.c2 = [b[0] + rand(-20, 20), b[1] - rand(100, 160)];
      p.spiral = { r: rand(20, 42), w: rand(9, 14) * (Math.random() < 0.5 ? -1 : 1) };
      p.color = T("ivory", 0);
      p.size = rand(1, 1.6);
      p.onArrive = function () { f.feed(); };
      return p;
    });
    W.addFx(new Flight(ps, { blend: "lighter" }));
  }

  /* =====================================================================
     STARS — every point of the name shoots upward on a streak and stays
     in the sky, twinkling; a few become bright, four-pointed stars
     ===================================================================== */

  var starfield = null;
  function ensureStars() {
    if (starfield) return starfield;
    starfield = W.addGarden({
      kind: "stars", layer: 1, list: [],
      draw: function (g, t) {
        g.globalCompositeOperation = "lighter";
        for (var i = 0; i < this.list.length; i++) {
          var s = this.list[i];
          var x = gx(s.nx), y = skyY(s.fy);
          var age = t - s.born;
          var flash = Math.max(0, 1 - age / 1.4);
          var tw = 0.62 + 0.38 * Math.sin(t * s.sp + s.ph) * Math.sin(t * s.sp * 0.37 + s.ph * 2);
          var a = Math.min(1, age * 2) * (s.big ? 0.95 : 0.7) * tw * (1 - 0.35 * W.moonLight * s.dimByMoon) + flash * 0.6;
          W.dot(g, s.c, x, y, s.r * (3 + flash * 3), a);
          if (s.big) {
            var L = s.r * (7 + 2.5 * tw);
            g.strokeStyle = U.rgba(s.c, a * 0.5);
            g.lineWidth = 0.8;
            g.beginPath();
            g.moveTo(x - L, y); g.lineTo(x + L, y);
            g.moveTo(x, y - L); g.lineTo(x, y + L);
            g.stroke();
          }
        }
        g.globalCompositeOperation = "source-over";
      }
    });
    return starfield;
  }

  function stars(parts) {
    var sf = ensureStars();
    var ps = parts.map(function (pt, i) {
      var p = base(pt);
      var keep = i % 3 === 0;
      var star = {
        nx: rand(0.02, 0.98), fy: Math.pow(Math.random(), 0.8),
        r: keep && Math.random() < 0.07 ? rand(1.3, 1.8) : rand(0.45, 1.1),
        ph: Math.random() * TAU, sp: rand(0.8, 2.6),
        c: U.pick([P.ivory, P.ivory, U.mixRGB(P.ivory, P.gold, 0.45), P.gold]),
        dimByMoon: Math.random()
      };
      star.big = star.r > 1.25;
      p.target = function () { return [gx(star.nx), skyY(star.fy)]; };
      var tg = p.target();
      var dx = tg[0] - pt.x, dy = tg[1] - pt.y;
      p.dur = rand(1.0, 1.8) * lightScale;
      p.ease = U.easeOut;
      p.c1 = [pt.x + dx * 0.25 + rand(-40, 40), pt.y + dy * 0.3];
      p.c2 = [pt.x + dx * 0.75, pt.y + dy * 0.8];
      p.color = star.c;
      p.size = keep ? 1.3 : 0.9;
      p.trail = true;
      p.fade = keep ? 0.25 : 0.6;
      p.onArrive = function () {
        if (keep) { star.born = W.time; sf.list.push(star); }
      };
      return p;
    });
    W.addFx(new Flight(ps, { blend: "lighter" }));
  }

  /* =====================================================================
     BUTTERFLIES — the points gather into a few small swirling clouds;
     each cloud opens its wings and flies off into the garden
     ===================================================================== */

  var WING_COLOURS = [
    { a: T("turquoise", 0.45), b: T("turquoise", -0.15) },
    { a: T("saffron", 0.4), b: T("saffron", -0.1) },
    { a: T("ivory", 0), b: T("gold", -0.05) },
    { a: T("turquoise", 0.3), b: T("gold", 0) }
  ];

  function Butterfly(x, y, col) {
    this.kind = "butterfly"; this.layer = 7;
    this.x = x; this.y = y; this.vx = 0; this.vy = -10;
    this.col = col; this.ph = Math.random() * TAU;
    this.size = rand(0.85, 1.2);
    this.open = 0; this.birth = W.time;
    this.tx = 0; this.ty = 0; this.nextPick = 0;
    this.speed = rand(32, 46);
  }
  Butterfly.prototype.pickTarget = function (t) {
    this.tx = gx(rand(0.05, 0.95));
    this.ty = G.top + G.height * rand(0.3, 0.62);
    this.nextPick = t + rand(3, 7);
  };
  Butterfly.prototype.update = function (dt, t) {
    var age = t - this.birth;
    this.open = U.easeOut(age / 0.9);
    if (age < 0.9) return; // unfolding its wings
    if (t > this.nextPick || Math.hypot(this.tx - this.x, this.ty - this.y) < 30) this.pickTarget(t);
    var dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy) || 1;
    var sp = age < 4 ? this.speed * 1.5 : this.speed;
    var k = Math.min(1, dt * 1.1);
    this.vx += (dx / d * sp - this.vx) * k;
    this.vy += (dy / d * sp - this.vy) * k;
    // the fluttering, uneven path of a real butterfly
    this.x += (this.vx + Math.sin(t * 1.7 + this.ph) * 12) * dt;
    this.y += (this.vy + Math.sin(t * 5.3 + this.ph) * 22) * dt;
  };
  Butterfly.prototype.draw = function (g, t) {
    var s = this.size * this.open;
    if (s <= 0.01) return;
    W.dot(g, this.col.b, this.x, this.y, 26 * s, 0.16 + 0.1 * W.moonLight);
    g.save();
    g.translate(this.x, this.y);
    var heading = Math.atan2(this.vy, this.vx) + Math.PI / 2;
    g.rotate(clamp(heading, -0.9, 0.9) * 0.5);
    var flap = Math.abs(Math.cos(t * 10 + this.ph));
    var ws = (0.2 + 0.8 * flap) * s;
    for (var side = -1; side <= 1; side += 2) {
      g.save();
      g.scale(side * ws, s);
      var grd = g.createRadialGradient(0, 0, 1, 0, 0, 17);
      grd.addColorStop(0, U.rgba(this.col.a, 0.96));
      grd.addColorStop(1, U.rgba(this.col.b, 0.92));
      g.fillStyle = grd;
      // forewing
      g.beginPath();
      g.moveTo(0, -1.5);
      g.bezierCurveTo(4, -13, 16, -15, 16, -6);
      g.bezierCurveTo(16, -1, 7, 1, 0, 0.5);
      g.fill();
      // hindwing
      g.beginPath();
      g.moveTo(0, 0.5);
      g.bezierCurveTo(9, 1, 13, 9, 8, 12.5);
      g.bezierCurveTo(4, 14.5, 1, 7, 0, 2.5);
      g.fill();
      // a pale spot near each wingtip
      g.beginPath();
      g.arc(10.5, -7.5, 1.6, 0, TAU);
      g.fillStyle = Col("ivory", 0, 0.6);
      g.fill();
      g.restore();
    }
    // body and antennae
    g.scale(s, s);
    g.fillStyle = Col("indigo", -0.4, 0.95);
    g.beginPath();
    g.ellipse(0, 1.5, 1.1, 6, 0, 0, TAU);
    g.fill();
    g.strokeStyle = Col("gold", -0.2, 0.8);
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(0, -4); g.quadraticCurveTo(-2, -9, -3.5, -10);
    g.moveTo(0, -4); g.quadraticCurveTo(2, -9, 3.5, -10);
    g.stroke();
    g.restore();
  };

  function butterflies(parts, frame, o) {
    var n = o.personal ? 1 : 4;
    var top = frame.cy - frame.h / 2;
    var clouds = [];
    for (var i = 0; i < n; i++) {
      clouds.push({
        x: frame.cx + (i - (n - 1) / 2) * frame.w * 0.27 + rand(-10, 10),
        y: top - rand(18, 70),
        got: 0, need: 0, born: false, col: WING_COLOURS[i % WING_COLOURS.length]
      });
    }
    var ps = parts.map(function (pt, i) {
      var c = clouds[i % n];
      c.need++;
      var p = base(pt);
      p.target = function () { return [c.x, c.y]; };
      p.dur = rand(1.3, 2.0) * lightScale;
      p.c1 = [pt.x + rand(-20, 20), pt.y - rand(30, 70)];
      p.c2 = [c.x + rand(-30, 30), c.y + rand(10, 40)];
      p.spiral = { r: rand(10, 20), w: rand(14, 20) };
      p.color = c.col.b;
      p.size = rand(0.9, 1.5);
      p.fade = 0.35;
      p.onArrive = function () {
        c.got++;
        if (!c.born && c.got >= c.need * 0.8) {
          c.born = true;
          W.addGarden(new Butterfly(c.x, c.y, c.col));
        }
      };
      return p;
    });
    W.addFx(new Flight(ps, {}));
  }

  /* =====================================================================
     DEW — the points pool into droplets above the card; the droplets float
     up and settle on grass and leaves, and catch the light
     ===================================================================== */

  var grass = null;
  function ensureGrass() {
    if (grass) return grass;
    var tufts = [];
    for (var i = 0; i < 16; i++) {
      var blades = [];
      var nb = 3 + ((Math.random() * 3) | 0);
      for (var k = 0; k < nb; k++) blades.push({ h: rand(12, 30), a: rand(-0.45, 0.45), off: rand(-4, 4) });
      tufts.push({ nx: (i + rand(0.1, 0.9)) / 16, blades: blades });
    }
    grass = W.addGarden({
      kind: "grass", layer: 4, tufts: tufts, anchors: [],
      draw: function (g, t) {
        var gr = U.easeOut((t - this.born) / (2.6 * lightScale));
        var anchors = [];
        g.lineCap = "round";
        this.tufts.forEach(function (tf) {
          var x0 = gx(tf.nx);
          tf.blades.forEach(function (bl) {
            var x = x0 + bl.off, y = W.groundY(x) + 1;
            var h = bl.h * gr;
            var a = bl.a + W.wind(t, x) * 0.12;
            var tx = x + Math.sin(a) * h, ty = y - Math.cos(a) * h;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + Math.sin(a) * h * 0.2, y - h * 0.6, tx, ty);
            g.strokeStyle = Col("leaf", -0.2, 0.9);
            g.lineWidth = 1.3;
            g.stroke();
            anchors.push([tx, ty]);
          });
        });
        this.anchors = anchors;
      }
    });
    return grass;
  }

  function Drop(x, y) {
    this.kind = "dew"; this.layer = 6;
    this.x = x; this.y = y; this.mass = 0; this.need = 1;
    this.state = "gather"; this.ph = Math.random() * TAU;
    this.host = null; this.hostK = 0; this.r = 0.8;
    this.t0 = 0; this.sx = 0; this.sy = 0;
  }
  Drop.prototype.anchor = function () {
    var a = this.host && this.host.anchors && this.host.anchors[this.hostK % Math.max(1, this.host.anchors.length)];
    return a || [this.x, this.y];
  };
  Drop.prototype.update = function (dt, t) {
    var target = 1.6 + Math.min(1, this.mass / this.need) * 2.4;
    this.r += (target - this.r) * Math.min(1, dt * 4);
    if (this.state === "gather") {
      this.y -= dt * 4;
      if (this.mass >= this.need * 0.8 || t - this.born > 5) {
        this.state = "float"; this.t0 = t; this.sx = this.x; this.sy = this.y;
        this.dur = rand(2.6, 3.6) * lightScale;
      }
    } else if (this.state === "float") {
      var u = U.easeInOut((t - this.t0) / this.dur);
      var a = this.anchor();
      var ty = a[1] + this.r * 0.9;
      var cx = (this.sx + a[0]) / 2 + Math.sin(this.ph) * 40, cy = Math.min(this.sy, ty) - 60;
      this.x = U.quad(this.sx, cx, a[0], u);
      this.y = U.quad(this.sy, cy, ty, u);
      if (u >= 1) this.state = "rest";
    } else {
      var b = this.anchor();
      this.x = b[0]; this.y = b[1] + this.r * 0.9;
    }
  };
  Drop.prototype.draw = function (g, t) {
    var r = this.r, x = this.x, y = this.y;
    var light = 0.55 + 0.45 * W.moonLight;
    W.dot(g, T("turquoise", 0.5), x, y, r * 4, 0.12 * light);
    var grd = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    grd.addColorStop(0, Col("ivory", 0, 0.25 * light));
    grd.addColorStop(0.75, Col("turquoise", 0.35, 0.32 * light));
    grd.addColorStop(1, Col("ivory", 0, 0.75 * light));
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.fillStyle = Col("ivory", 0, 0.9 * light);
    g.beginPath();
    g.arc(x - r * 0.35, y - r * 0.38, Math.max(0.5, r * 0.26), 0, TAU);
    g.fill();
    // now and then, a glint
    var gl = Math.sin(t * 0.9 + this.ph * 3) * Math.sin(t * 0.37 + this.ph);
    var thr = 0.8 - 0.25 * W.moonLight;
    if (gl > thr && this.state === "rest") {
      var k = (gl - thr) / (1 - thr);
      var L = r * (3 + 5 * k);
      g.globalCompositeOperation = "lighter";
      W.dot(g, P.ivory, x - r * 0.35, y - r * 0.38, r * 2.4, k * 0.8);
      g.strokeStyle = Col("gold", 0.4, k * 0.6);
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x - r * 0.35 - L, y - r * 0.38); g.lineTo(x - r * 0.35 + L, y - r * 0.38);
      g.moveTo(x - r * 0.35, y - r * 0.38 - L); g.lineTo(x - r * 0.35, y - r * 0.38 + L);
      g.stroke();
      g.globalCompositeOperation = "source-over";
    }
  };

  function dew(parts, frame, o) {
    var gs = ensureGrass();
    var hosts = [gs].concat(W.garden.filter(function (o) { return o.kind === "tulip" || o.kind === "narcissus"; }));
    var n = o.personal ? 7 : 14, drops = [];
    var top = frame.cy - frame.h / 2;
    for (var i = 0; i < n; i++) {
      var d = new Drop(frame.cx + rand(-0.38, 0.38) * frame.w, top - rand(8, 60));
      // half on the grass, the rest on whatever else is growing
      d.host = i % 2 === 0 || hosts.length === 1 ? gs : hosts[1 + (i % (hosts.length - 1))];
      d.hostK = (Math.random() * 60) | 0;
      d.need = 0;
      drops.push(W.addGarden(d));
    }
    var ps = parts.map(function (pt, i) {
      var d = drops[i % n];
      d.need++;
      var p = base(pt);
      p.target = function () { return [d.x, d.y]; };
      p.dur = rand(0.9, 1.6) * lightScale;
      p.c1 = [pt.x + rand(-15, 15), pt.y - rand(10, 30)];
      p.c2 = [d.x + rand(-15, 15), d.y + rand(5, 25)];
      p.color = T("turquoise", 0.45);
      p.size = rand(0.8, 1.2);
      p.fade = 0.3;
      p.onArrive = function () { d.mass++; };
      return p;
    });
    W.addFx(new Flight(ps, { blend: "lighter" }));
  }

  /* =====================================================================
     MOON — the points sweep up in a long arc of light and fill a disc;
     the full moon rises a little and its light settles over everything
     ===================================================================== */

  var moon = null;
  function ensureMoon() {
    if (moon) return moon;
    moon = {
      kind: "moon", layer: 2, fill: 0, riseStart: -1, rise: 0,
      nx: 0.82, fy: 0.42,
      R: function () { return clamp(G.width * 0.032, 22, 44); },
      pos: function () {
        var fy = G.width < 600 ? 0.62 : this.fy; // keep clear of the opening line on phones
        return [gx(this.nx), skyY(fy) + 40 * (1 - this.rise)];
      },
      update: function (dt, t) {
        if (this.fill > 0.85 && this.riseStart < 0) this.riseStart = t;
        if (this.riseStart >= 0) this.rise = U.easeInOut((t - this.riseStart) / (7 * lightScale));
        var a = U.smooth(this.fill * 1.1);
        this.pulse = (this.pulse || 0) * Math.max(0, 1 - dt * 0.12);
        W.moonLight = Math.min(1, a * (0.35 + 0.65 * this.rise) + this.pulse * 0.35);
      },
      draw: function (g, t) {
        var a = U.smooth(this.fill * 1.1);
        if (a <= 0) return;
        var p = this.pos(), x = p[0], y = p[1], R = this.R();
        var L = W.moonLight;
        // halo
        var hr = R * (2.4 + 2.6 * this.rise + 1.6 * (this.pulse || 0));
        var hg = g.createRadialGradient(x, y, R * 0.8, x, y, hr);
        hg.addColorStop(0, Col("gold", 0.3, 0.24 * L));
        hg.addColorStop(1, Col("gold", 0.3, 0));
        g.fillStyle = hg;
        g.beginPath(); g.arc(x, y, hr, 0, TAU); g.fill();
        // disc
        g.globalAlpha = a;
        var dg = g.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
        dg.addColorStop(0, Col("ivory", 0, 1));
        dg.addColorStop(0.7, Col("ivory", -0.05, 1));
        dg.addColorStop(1, Col("ivory", -0.16, 1));
        g.fillStyle = dg;
        g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
        // faint maria
        g.fillStyle = Col("gold", -0.3, 0.12);
        [[-0.3, -0.15, 0.28], [0.22, 0.1, 0.22], [-0.05, 0.35, 0.16], [0.3, -0.32, 0.12]].forEach(function (m) {
          g.beginPath(); g.arc(x + m[0] * R, y + m[1] * R, m[2] * R, 0, TAU); g.fill();
        });
        g.globalAlpha = 1;
      }
    };
    W.addGarden(moon);
    // moonlight washing over the garden, drawn beneath everything
    W.addGarden({
      kind: "moonlight", layer: 0,
      draw: function (g) {
        var L = W.moonLight;
        if (L <= 0.01) return;
        var p = moon.pos();
        // fades to nothing before the ground and the page edges: no hard edges
        var rad = Math.max(60, G.ground - p[1]) * 1.15;
        var wg = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
        wg.addColorStop(0, Col("ivory", 0, 0.1 * L));
        wg.addColorStop(0.5, Col("ivory", 0, 0.038 * L));
        wg.addColorStop(1, Col("ivory", 0, 0));
        g.fillStyle = wg;
        g.beginPath(); g.arc(p[0], p[1], rad, 0, TAU); g.fill();
      }
    });
    return moon;
  }

  function moonForm(parts) {
    var m = ensureMoon();
    var n = parts.length;
    var ps = parts.map(function (pt) {
      var p = base(pt);
      var ang = Math.random() * TAU, rr = Math.sqrt(Math.random()) * 0.92;
      p.target = function () {
        var c = m.pos(), R = m.R();
        return [c[0] + Math.cos(ang) * rr * R, c[1] + Math.sin(ang) * rr * R];
      };
      var tg = p.target();
      var side = tg[0] > pt.x ? -1 : 1;
      p.dur = rand(2.6, 3.6) * lightScale;
      p.c1 = [pt.x + side * rand(40, 140), pt.y - rand(140, 260)];
      p.c2 = [tg[0] + side * rand(120, 260), tg[1] + rand(-30, 80)];
      p.color = T("ivory", 0);
      p.size = rand(1.1, 1.7);
      p.trail = true;
      p.fade = 0.6;
      var full = m.fill >= 1;
      p.onArrive = function () {
        if (full) m.pulse = Math.min(1, (m.pulse || 0) + 2 / n);
        else m.fill = Math.min(1, m.fill + 1 / n);
      };
      return p;
    });
    W.addFx(new Flight(ps, { blend: "lighter" }));
  }

  /* =====================================================================
     A SOFT LIGHT — for any name: the points drift together into one warm,
     breathing light that floats quietly in the garden
     ===================================================================== */

  function Lantern() {
    this.kind = "light"; this.layer = 7;
    this.nx = rand(0.08, 0.92); this.fy = rand(0.3, 0.62);
    this.ph = Math.random() * TAU; this.fill = 0;
    this.x = 0; this.y = 0;
  }
  Lantern.prototype.update = function (dt, t) {
    this.x = gx(this.nx) + Math.sin(t * 0.21 + this.ph) * 28;
    this.y = G.top + G.height * this.fy + Math.sin(t * 0.33 + this.ph * 2) * 12;
  };
  Lantern.prototype.draw = function (g, t) {
    var a = U.smooth(this.fill) * (0.86 + 0.14 * Math.sin(t * 1.1 + this.ph));
    if (a <= 0) return;
    g.globalCompositeOperation = "lighter";
    W.dot(g, P.saffron, this.x, this.y, 40, 0.18 * a);
    W.dot(g, U.mixRGB(P.saffron, P.ivory, 0.45), this.x, this.y, 14, 0.5 * a);
    W.dot(g, P.ivory, this.x, this.y, 4.5, 0.95 * a);
    g.globalCompositeOperation = "source-over";
  };

  function lightForm(parts) {
    var L = new Lantern();
    L.update(0, W.time);
    W.addGarden(L);
    var n = parts.length;
    var ps = parts.map(function (pt) {
      var p = base(pt);
      var ang = Math.random() * TAU, rr = rand(0, 6);
      p.target = function () { return [L.x + Math.cos(ang) * rr, L.y + Math.sin(ang) * rr]; };
      var tg = p.target();
      p.dur = rand(2.0, 3.0) * lightScale;
      p.c1 = [pt.x + rand(-40, 40), pt.y - rand(60, 140)];
      p.c2 = [tg[0] + rand(-90, 90), tg[1] + rand(20, 110)];
      p.wobble = 14;
      p.color = U.mixRGB(P.saffron, P.ivory, 0.5);
      p.size = rand(1, 1.5);
      p.fade = 0.7;
      p.onArrive = function () { L.fill = Math.min(1, L.fill + 1 / n); };
      return p;
    });
    W.addFx(new Flight(ps, { blend: "lighter" }));
  }

  /* ---------- entry point ---------- */

  var FORMS = {
    tulip: tulip,
    star: stars,
    butterfly: butterflies,
    narcissus: narcissus,
    dew: dew,
    moon: moonForm,
    light: lightForm
  };
  W.formNames = Object.keys(FORMS);

  // opts.personal: a single name planted by the viewer (one plant, not three)
  W.transform = function (form, parts, frame, opts) {
    ensureGround();
    (FORMS[form] || lightForm)(parts, frame, opts || {});
  };
})();
