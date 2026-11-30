/* Where Is Her Name? — ink
 *  - dissolve(card): the word "Bibi" leaves the paper like ink spreading in water
 *  - makeWriting(text): the real name, rasterised in the calligraphy font, then
 *    revealed stroke by stroke, right to left, in the order a hand would write it
 */
(function () {
  "use strict";
  var W = window.WIHN;
  var U = W.util;

  /* ---------- card geometry (cards are rotated a little) ---------- */

  W.cardFrame = function (card) {
    var r = card.getBoundingClientRect();
    var rot = (parseFloat(card.style.getPropertyValue("--rot")) || 0) * Math.PI / 180;
    return {
      cx: r.left + r.width / 2 + window.scrollX,
      cy: r.top + r.height / 2 + window.scrollY,
      w: card.offsetWidth,
      h: card.offsetHeight,
      rot: rot
    };
  };

  // card-local point (from the card's top-left, unrotated) -> page point
  W.toPage = function (f, lx, ly) {
    var x = lx - f.w / 2, y = ly - f.h / 2;
    var c = Math.cos(f.rot), s = Math.sin(f.rot);
    return [f.cx + x * c - y * s, f.cy + x * s + y * c];
  };
  // centre-relative point -> page point
  W.fromCentre = function (f, x, y) {
    var c = Math.cos(f.rot), s = Math.sin(f.rot);
    return [f.cx + x * c - y * s, f.cy + x * s + y * c];
  };

  function localBox(el, card) {
    var x = 0, y = 0, n = el;
    while (n && n !== card) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { left: x, top: y, w: el.offsetWidth, h: el.offsetHeight };
  }

  /* ---------- 1. "Bibi" dissolves like ink in water ---------- */

  var INK_GREY = W.tone("night", 0.12); // the record's own cold ink

  W.dissolve = function (card) {
    var field = card.querySelector(".value--name");
    var f = W.cardFrame(card);
    var box = localBox(field, card);
    var pad = 8;
    var cw = Math.ceil(box.w + pad * 2), ch = Math.ceil(box.h + pad * 2);
    var off = document.createElement("canvas");
    off.width = cw; off.height = ch;
    var g = off.getContext("2d");
    g.fillStyle = "#000";
    g.textBaseline = "middle";

    Array.prototype.forEach.call(field.children, function (sp) {
      var txt = sp.textContent;
      if (!txt.trim()) return;
      var b = localBox(sp, card);
      var cs = getComputedStyle(sp);
      g.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      var rtl = sp.dir === "rtl";
      g.direction = rtl ? "rtl" : "ltr";
      g.textAlign = rtl ? "right" : "left";
      g.fillText(txt, (rtl ? b.left + b.w : b.left) - box.left + pad, b.top + b.h / 2 - box.top + pad);
    });

    var data = g.getImageData(0, 0, cw, ch).data;
    var parts = [];
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        var a = data[(y * cw + x) * 4 + 3];
        if (a < 70) continue;
        var p = W.toPage(f, box.left - pad + x + 0.5, box.top - pad + y + 0.5);
        parts.push({
          x: p[0], y: p[1],
          vx: U.rand(-7, 7), vy: U.rand(-5, 9),
          seed: Math.random() * 100,
          life: U.rand(1.8, 3.2),
          grow: U.rand(3.5, 9),
          a0: (a / 255) * U.rand(0.55, 0.85),
          tendril: Math.random() < 0.12
        });
      }
    }
    // the words leave the paper at once; the ink takes over
    field.style.transition = "none";
    field.style.opacity = "0";

    var age = 0;
    W.addFx({
      update: function (dt, t) {
        age += dt;
        var alive = false;
        for (var i = 0; i < parts.length; i++) {
          var q = parts[i];
          var k = age / q.life;
          if (k >= 1) continue;
          alive = true;
          // slow curling currents, a gentle sink, drag like water
          var cx = Math.sin(q.y * 0.07 + t * 1.3 + q.seed) + Math.sin(q.y * 0.019 + q.seed * 0.3);
          var cy = Math.cos(q.x * 0.06 + t * 1.1 + q.seed) * 0.6 + 0.55;
          var force = q.tendril ? 22 : 10;
          q.vx += cx * force * dt;
          q.vy += cy * force * dt;
          q.vx *= 1 - 1.6 * dt;
          q.vy *= 1 - 1.6 * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
        }
        return alive;
      },
      draw: function (ctx) {
        for (var i = 0; i < parts.length; i++) {
          var q = parts[i];
          var k = age / q.life;
          if (k >= 1) continue;
          var r = 0.7 + Math.pow(k, 0.7) * q.grow * (q.tendril ? 0.6 : 1);
          // starts crisp and dark, blooms soft and pale
          var a = q.a0 * Math.pow(1 - k, 1.6) * (k < 0.04 ? 1 : 0.9 / (1 + k * 3));
          W.dot(ctx, INK_GREY, q.x, q.y, r * 1.6, a);
        }
      }
    });
  };

  /* ---------- 2. the name, written stroke by stroke ---------- */

  // Measure how large the name can be inside a box of maxW x maxH (CSS px).
  // fontCss: a CSS font-family list; style: "" or "italic"; dir: "rtl" | "ltr"
  W.fitFontPx = function (text, fontCss, maxW, maxH, capPx, style, dir) {
    var g = document.createElement("canvas").getContext("2d");
    g.font = (style ? style + " " : "") + "100px " + fontCss;
    g.direction = dir || "rtl";
    var m = g.measureText(text);
    var w = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) || m.width;
    var h = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 100;
    return Math.min(capPx, 100 * maxW / w, 100 * maxH / h);
  };

  W.makeWriting = function (text, fontPx, fontCss, dir, style) {
    dir = dir || "rtl";
    var rtl = dir === "rtl";
    var S = W.dpr || 1;
    var meas = document.createElement("canvas").getContext("2d");
    meas.font = (style ? style + " " : "") + fontPx * S + "px " + fontCss;
    meas.direction = dir;
    meas.textAlign = "center";
    var m = meas.measureText(text);
    var pad = Math.ceil(6 * S);
    var left = Math.ceil(m.actualBoundingBoxLeft), right = Math.ceil(m.actualBoundingBoxRight);
    var asc = Math.ceil(m.actualBoundingBoxAscent), desc = Math.ceil(m.actualBoundingBoxDescent);
    var cw = left + right + pad * 2, ch = asc + desc + pad * 2;

    var cvs = document.createElement("canvas");
    cvs.width = cw; cvs.height = ch;
    var g = cvs.getContext("2d");
    g.font = meas.font;
    g.direction = dir;
    g.textAlign = "center";
    g.fillStyle = "#000";
    g.fillText(text, pad + left, pad + asc);
    var img = g.getImageData(0, 0, cw, ch);
    var A = new Uint8Array(cw * ch);
    var i, n = cw * ch;
    for (i = 0; i < n; i++) A[i] = img.data[i * 4 + 3];

    /* -- find the separate pieces of ink (connected components) -- */
    var label = new Int32Array(n).fill(-1);
    var comps = [];
    var stack = new Int32Array(n);
    for (i = 0; i < n; i++) {
      if (A[i] === 0 || label[i] !== -1) continue;
      var id = comps.length;
      var c = { minX: 1e9, maxX: -1, minY: 1e9, maxY: -1, area: 0, sx: 0, sy: 0 };
      var sp = 0;
      stack[sp++] = i; label[i] = id;
      while (sp) {
        var j = stack[--sp];
        var x = j % cw, y = (j / cw) | 0;
        c.area += A[j]; c.sx += x * A[j]; c.sy += y * A[j];
        if (x < c.minX) c.minX = x; if (x > c.maxX) c.maxX = x;
        if (y < c.minY) c.minY = y; if (y > c.maxY) c.maxY = y;
        if (x > 0 && A[j - 1] && label[j - 1] === -1) { label[j - 1] = id; stack[sp++] = j - 1; }
        if (x < cw - 1 && A[j + 1] && label[j + 1] === -1) { label[j + 1] = id; stack[sp++] = j + 1; }
        if (y > 0 && A[j - cw] && label[j - cw] === -1) { label[j - cw] = id; stack[sp++] = j - cw; }
        if (y < ch - 1 && A[j + cw] && label[j + cw] === -1) { label[j + cw] = id; stack[sp++] = j + cw; }
      }
      c.cx = c.sx / c.area; c.cy = c.sy / c.area;
      comps.push(c);
    }

    /* -- order them as a hand would: body strokes in reading order, each
          followed by its dots and small marks -- */
    var maxArea = 0;
    comps.forEach(function (c) { if (c.area > maxArea) maxArea = c.area; });
    var big = comps.filter(function (c) { return c.area >= maxArea * 0.1; });
    var small = comps.filter(function (c) { return c.area < maxArea * 0.1; });
    big.sort(function (a, b) { return rtl ? b.maxX - a.maxX : a.minX - b.minX; });
    big.forEach(function (b) { b.dots = []; });
    small.forEach(function (s) {
      var best = null, bestD = 1e9;
      big.forEach(function (b) {
        var d = s.cx < b.minX ? b.minX - s.cx : s.cx > b.maxX ? s.cx - b.maxX : 0;
        if (d < bestD) { bestD = d; best = b; }
      });
      (best || big[0]).dots.push(s);
    });
    var totalW = 0;
    big.forEach(function (b) { totalW += b.maxX - b.minX + 1; });
    var cur = 0;
    big.forEach(function (b) {
      b.s = cur;
      b.e = cur + 0.3 + 1.7 * (b.maxX - b.minX + 1) / totalW;
      cur = b.e + 0.06;               // the pen lifts
      b.dots.sort(function (a, c) { return rtl ? c.cx - a.cx : a.cx - c.cx; });
      b.dots.forEach(function (d) {
        d.s = cur; d.e = cur + 0.16;  // a quick dab
        cur = d.e + 0.04;
      });
    });
    var total = cur;

    /* -- per-pixel moment of writing, 0..1 -- */
    var idx = [], T = [];
    for (i = 0; i < n; i++) {
      if (!A[i]) continue;
      var cc = comps[label[i]];
      var px = i % cw, py = (i / cw) | 0, tt;
      if (cc.dots) {
        var u = (rtl ? cc.maxX - px : px - cc.minX) / (cc.maxX - cc.minX + 1);
        // a slightly slanted pen front, so strokes don't read as a wipe
        var v = (py - cc.minY) / (cc.maxY - cc.minY + 1);
        u = U.clamp(u * 0.9 + (v - 0.5) * 0.12 + 0.05, 0, 1);
        tt = cc.s + (cc.e - cc.s) * u;
      } else {
        var r = Math.max(cc.maxX - cc.minX, cc.maxY - cc.minY) / 2 + 1;
        var dd = Math.hypot(px - cc.cx, py - cc.cy) / r;
        tt = cc.s + (cc.e - cc.s) * U.clamp(dd, 0, 1);
      }
      idx.push(i);
      T.push(tt / total);
    }
    var idxA = new Int32Array(idx), TA = new Float32Array(T);

    // where the pen is, moment by moment (for a faint glow at its tip)
    var NB = 90, bx = new Float32Array(NB), by = new Float32Array(NB), bw = new Float32Array(NB);
    for (i = 0; i < idxA.length; i++) {
      var b = Math.min(NB - 1, (TA[i] * NB) | 0), j2 = idxA[i], w = A[j2];
      bx[b] += (j2 % cw) * w; by[b] += ((j2 / cw) | 0) * w; bw[b] += w;
    }

    var out = g.createImageData(cw, ch);
    var D = out.data;
    var INK = W.tone("pomegranate", -0.42), WET = W.tone("pomegranate", 0.08);
    var SOFT = 0.035;

    return {
      cvs: cvs, cw: cw, ch: ch, S: S,
      wCss: cw / S, hCss: ch / S,

      // p: writing progress 0..1 ; erase: lift-off progress 0..1
      render: function (p, erase) {
        for (var k = 0; k < idxA.length; k++) {
          var j = idxA[k], tv = TA[k];
          var a = (p - tv) / SOFT;
          a = a < 0 ? 0 : a > 1 ? 1 : a;
          if (erase > 0) {
            var e = (erase - tv * 0.85) / 0.15;
            a *= 1 - (e < 0 ? 0 : e > 1 ? 1 : e);
          }
          var wet = 1 - (p - tv) / 0.14;
          wet = wet < 0 ? 0 : wet > 1 ? 1 : wet;
          var o = j * 4;
          D[o] = INK[0] + (WET[0] - INK[0]) * wet;
          D[o + 1] = INK[1] + (WET[1] - INK[1]) * wet;
          D[o + 2] = INK[2] + (WET[2] - INK[2]) * wet;
          D[o + 3] = A[j] * a;
        }
        g.putImageData(out, 0, 0);
      },

      // pen tip in centre-relative CSS px, or null between strokes
      tip: function (p) {
        var b = Math.min(NB - 1, Math.max(0, (p * NB) | 0));
        if (bw[b] < 1) return null;
        return [bx[b] / bw[b] / S - cw / S / 2, by[b] / bw[b] / S - ch / S / 2];
      },

      // points of ink to become particles, centre-relative CSS px
      sample: function (target) {
        var dense = 0, k;
        for (k = 0; k < idxA.length; k++) if (A[idxA[k]] > 140) dense++;
        var st = Math.max(1, Math.round(Math.sqrt(dense / target)));
        var res = [];
        for (k = 0; k < idxA.length; k++) {
          var j = idxA[k];
          if (A[j] <= 140) continue;
          var x = j % cw, y = (j / cw) | 0;
          if (x % st || y % st) continue;
          res.push({
            lx: (x + U.rand(-0.5, 0.5) * st) / S - cw / S / 2,
            ly: (y + U.rand(-0.5, 0.5) * st) / S - ch / S / 2,
            t: TA[k]
          });
        }
        return res;
      }
    };
  };
})();
