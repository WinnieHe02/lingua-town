/* Where Is Her Name? — drawing engine
 * One fixed, full-viewport canvas over the page. Everything is drawn in page
 * coordinates; the view is shifted by the scroll position each frame.
 *   W.garden : things that stay (flowers, stars, moon…), sorted by layer
 *   W.fx     : things that pass (ink, writing, particles in flight)
 */
(function () {
  "use strict";
  var W = (window.WIHN = window.WIHN || {});

  var canvas = document.getElementById("fx");
  var ctx = canvas.getContext("2d");
  var gardenEl = document.getElementById("garden");

  W.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  W.garden = [];
  W.fx = [];
  W.time = 0;
  W.moonLight = 0; // 0..1, rises when the moon is restored

  /* ---------- small maths ---------- */
  var U = (W.util = {
    rand: function (a, b) { return a + Math.random() * (b - a); },
    pick: function (arr) { return arr[(Math.random() * arr.length) | 0]; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    smooth: function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); },
    easeOut: function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return 1 - Math.pow(1 - t, 3); },
    easeInOut: function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    easeOutBack: function (t) {
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var c1 = 1.4, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    // quadratic / cubic bezier on numbers
    quad: function (a, b, c, t) { var m = 1 - t; return m * m * a + 2 * m * t * b + t * t * c; },
    cubic: function (a, b, c, d, t) {
      var m = 1 - t;
      return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d;
    },
    mixRGB: function (a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    },
    rgba: function (c, a) {
      return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a.toFixed(3) + ")";
    }
  });

  /* ---------- the palette, read once from the CSS variables ---------- */
  var rootStyle = getComputedStyle(document.documentElement);
  function hexRGB(v) {
    v = (v || "").trim().replace("#", "");
    if (v.length === 3) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }
  W.P = {};
  ["night", "lapis", "indigo", "turquoise", "saffron", "pomegranate", "ivory", "leaf", "gold"].forEach(function (k) {
    W.P[k] = hexRGB(rootStyle.getPropertyValue("--" + k));
  });
  // A tone of one palette colour: k < 0 deepens it toward the night,
  // k > 0 lightens it toward ivory. Never introduces a new hue.
  W.tone = function (name, k) {
    var c = W.P[name];
    if (!k) return c.slice();
    return k < 0 ? U.mixRGB(c, [6, 8, 12], -k) : U.mixRGB(c, W.P.ivory, k);
  };
  W.col = function (name, k, a) { return U.rgba(W.tone(name, k), a == null ? 1 : a); };

  // Gentle, layered wind. Returns roughly -1..1.
  W.wind = function (t, x) {
    return Math.sin(t * 0.45 + x * 0.0035) * 0.6 + Math.sin(t * 1.15 + x * 0.011) * 0.28 +
      Math.sin(t * 2.3 + x * 0.02) * 0.12;
  };

  /* ---------- soft round sprites, cached by colour ---------- */
  var spriteCache = {};
  W.sprite = function (rgb) {
    var key = (rgb[0] | 0) + "," + (rgb[1] | 0) + "," + (rgb[2] | 0);
    var s = spriteCache[key];
    if (s) return s;
    s = document.createElement("canvas");
    s.width = s.height = 64;
    var g = s.getContext("2d");
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(" + key + ",1)");
    grd.addColorStop(0.35, "rgba(" + key + ",0.55)");
    grd.addColorStop(1, "rgba(" + key + ",0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    spriteCache[key] = s;
    return s;
  };
  // Quantise a colour so the sprite cache stays small.
  W.qrgb = function (c) {
    return [Math.round(c[0] / 8) * 8, Math.round(c[1] / 8) * 8, Math.round(c[2] / 8) * 8];
  };
  W.dot = function (g, rgb, x, y, r, a) {
    if (a <= 0.003 || r <= 0.05) return;
    g.globalAlpha = a > 1 ? 1 : a;
    g.drawImage(W.sprite(W.qrgb(rgb)), x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  };

  /* ---------- geometry of the garden (page coordinates) ---------- */
  var geom = { left: 0, right: 0, width: 0, top: 0, ground: 0, height: 0, sky: 0 };
  function measure() {
    var r = gardenEl.getBoundingClientRect();
    var sx = window.scrollX, sy = window.scrollY;
    geom.left = r.left + sx;
    geom.right = r.right + sx;
    geom.width = r.width;
    geom.top = r.top + sy;          // top of the reserved garden band
    geom.ground = r.bottom + sy;    // where flowers stand
    geom.height = r.height;
    geom.sky = 0;                   // the sky reaches the top of the page
  }
  W.geom = geom;
  W.measure = measure;

  /* ---------- canvas sizing ---------- */
  var dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    W.dpr = dpr;
    measure();
  }
  window.addEventListener("resize", resize);
  resize();

  /* ---------- adding things ---------- */
  var needsSort = false;
  W.addGarden = function (obj) {
    obj.layer = obj.layer || 0;
    obj.born = W.time;
    W.garden.push(obj);
    needsSort = true;
    return obj;
  };
  W.addFx = function (obj) {
    obj.born = W.time;
    W.fx.push(obj);
    return obj;
  };
  W.findGarden = function (kind) {
    return W.garden.filter(function (g) { return g.kind === kind; });
  };

  /* ---------- the loop ---------- */
  var last = performance.now() / 1000;
  function frame(nowMs) {
    var t = nowMs / 1000;
    var dt = Math.min(0.05, Math.max(0, t - last));
    last = t;
    W.time = t;
    measure();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -window.scrollX * dpr, -window.scrollY * dpr);

    if (needsSort) {
      W.garden.sort(function (a, b) { return a.layer - b.layer; });
      needsSort = false;
    }
    var i, o;
    for (i = 0; i < W.garden.length; i++) {
      o = W.garden[i];
      if (o.update) o.update(dt, t);
      ctx.save();
      o.draw(ctx, t);
      ctx.restore();
    }
    for (i = 0; i < W.fx.length; i++) {
      o = W.fx[i];
      var alive = o.update ? o.update(dt, t) : true;
      if (alive === false) { W.fx.splice(i, 1); i--; continue; }
      ctx.save();
      o.draw(ctx, t);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
