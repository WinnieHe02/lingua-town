// Cute drawings of the catalogue items (shared/consumables.js), with the Canvas 2D API.
// Everything is drawn in a 40 x 40 unit box, standing on y ≈ 36; drawThing() scales it to size.
import { consumableById } from "/shared/consumables.js";

const INK = "#5b4038";

function setup(ctx) { ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.strokeStyle = INK; }
function shape(ctx, fill, path, lw = 1.6) {
  ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill();
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
}
const rr = (ctx, x, y, w, h, r) => ctx.roundRect(x, y, w, h, r);
const circ = (ctx, x, y, r) => ctx.arc(x, y, r, 0, Math.PI * 2);
const ell = (ctx, x, y, rx, ry) => ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);

function steam(ctx, x, y) {
  ctx.strokeStyle = "rgba(160, 160, 170, 0.6)"; ctx.lineWidth = 1.4;
  for (const dx of [-3, 3]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y);
    ctx.bezierCurveTo(x + dx - 3, y - 4, x + dx + 3, y - 6, x + dx, y - 10); ctx.stroke();
  }
}

const ART = {
  mug(ctx, a) {
    shape(ctx, "#ffffff", () => rr(ctx, 9, 16, 20, 20, 4));
    ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(30, 25, 5, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    shape(ctx, a.liquid, () => ell(ctx, 19, 17, 9.5, 2.6), 1.2);
    if (a.top === "art") { ctx.strokeStyle = "#fff6e8"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(19, 17.5, 2.5, 0, Math.PI * 2); ctx.stroke(); }
    if (a.top === "foam") shape(ctx, "#f6ead8", () => ell(ctx, 19, 16.5, 8, 2.2), 0);
    if (a.top === "whip" || a.top === "tower") {
      const n = a.top === "tower" ? 3 : 1;
      for (let i = 0; i < n; i++) shape(ctx, "#fffaf2", () => ell(ctx, 19, 14 - i * 5, 8 - i * 1.5, 4), 1.2);
      shape(ctx, "#e05d5d", () => circ(ctx, 19, 10 - (n - 1) * 5 - 2, 1.8), 0);
    }
    ctx.fillStyle = "#f28c8c"; ctx.fillRect(11, 26, 16, 2.5);
    if (a.top !== "whip" && a.top !== "tower") steam(ctx, 19, 12);
  },
  iced(ctx, a) {
    // a tall clear cup with ice cubes, a lid and a straw
    shape(ctx, "rgba(220, 238, 250, 0.7)", () => { ctx.moveTo(11, 11); ctx.lineTo(29, 11); ctx.lineTo(27, 37); ctx.lineTo(13, 37); ctx.closePath(); });
    if (!a.onlyIce) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(11.8, 16); ctx.lineTo(28.2, 16); ctx.lineTo(26.9, 36); ctx.lineTo(13.1, 36); ctx.closePath(); ctx.clip();
      ctx.fillStyle = a.liquid; ctx.fillRect(10, 16, 20, 21);
      if (a.milk) { ctx.fillStyle = "rgba(255, 250, 240, 0.75)"; ctx.fillRect(10, 16, 20, 6); }
      ctx.restore();
    }
    for (const [x, y] of [[15, 18], [21, 20], [17, 25], [23, 27], [15, 31]]) {
      shape(ctx, "rgba(255,255,255,0.75)", () => rr(ctx, x, y, 5, 5, 1.2), 0.8);
    }
    shape(ctx, "#ffffff", () => rr(ctx, 10, 9, 20, 3.5, 1.5), 1.2);
    ctx.strokeStyle = "#f28c8c"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(22, 10); ctx.lineTo(25, 2); ctx.stroke();
  },
  album(ctx, a) {
    // a K-pop album: a square case in its version's colour, with a star and a photocard peeking out
    shape(ctx, "#fff6e8", () => rr(ctx, 22, 9, 10, 15, 1.5), 1.1);
    shape(ctx, a.color || "#f15bb5", () => rr(ctx, 7, 12, 26, 25, 2.5));
    shape(ctx, "rgba(255,255,255,0.85)", () => { const cx = 20, cy = 24.5, R = 6, r = 2.6; ctx.moveTo(cx, cy - R); for (let i = 1; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad); } ctx.closePath(); }, 0.8);
  },
  // ---- Dalbit 24 (the convenience store)
  cupnoodle(ctx, a) {
    // a cup ramyeon: a tapered paper cup with a coloured band; ready = lid peeled back, noodles and steam
    shape(ctx, "#fffaf2", () => { ctx.moveTo(9, 13); ctx.lineTo(31, 13); ctx.lineTo(28, 37); ctx.lineTo(12, 37); ctx.closePath(); });
    shape(ctx, a.color || "#e05d5d", () => { ctx.moveTo(10.2, 20); ctx.lineTo(29.8, 20); ctx.lineTo(29, 28); ctx.lineTo(11, 28); ctx.closePath(); }, 1.1);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 6px system-ui"; ctx.textAlign = "center"; ctx.fillText("면", 20, 26.5);
    if (a.ready) {
      shape(ctx, "#f2d28b", () => ell(ctx, 20, 13, 11, 2.6), 1.1);
      ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 0.9;
      for (const dx of [-6, -2, 2, 6]) { ctx.beginPath(); ctx.moveTo(20 + dx, 12); ctx.quadraticCurveTo(21 + dx, 14, 20 + dx, 15); ctx.stroke(); }
      shape(ctx, "#fffaf2", () => { ctx.moveTo(25, 12); ctx.lineTo(33, 4); ctx.lineTo(36, 7); ctx.lineTo(30, 13); ctx.closePath(); }, 1.1);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(14, 2); ctx.lineTo(19, 14); ctx.moveTo(17, 2); ctx.lineTo(21, 14); ctx.stroke();
      steam(ctx, 15, 9);
    } else {
      shape(ctx, "#f1f1f1", () => rr(ctx, 8, 10.5, 24, 3.5, 1.5), 1.2);
    }
  },
  samgak(ctx) {
    // a triangle kimbap in its wrapper: rice, a strip of seaweed, a red tab
    shape(ctx, "#fdfaf2", () => { ctx.moveTo(20, 7); ctx.lineTo(35, 34); ctx.lineTo(5, 34); ctx.closePath(); });
    shape(ctx, "#2f3b2f", () => rr(ctx, 14, 23, 12, 11, 1), 1);
    shape(ctx, "#e63946", () => rr(ctx, 18.5, 6, 3, 8, 1), 0.8);
    ctx.fillStyle = "#f6c453"; ctx.beginPath(); circ(ctx, 20, 18, 2.6); ctx.fill();
  },
  dosirak(ctx, a) {
    // a lunchbox: a clear lid over rice and side dishes
    shape(ctx, "#2f2f3a", () => rr(ctx, 5, 17, 30, 18, 2.5));
    shape(ctx, "#ffffff", () => rr(ctx, 7, 19, 13, 14, 1.5), 0.8);
    shape(ctx, "#e76f51", () => rr(ctx, 21, 19, 12, 6, 1.5), 0.8);
    shape(ctx, "#8ab17d", () => rr(ctx, 21, 26, 6, 7, 1.5), 0.8);
    shape(ctx, "#f4a261", () => rr(ctx, 27.5, 26, 5.5, 7, 1.5), 0.8);
    shape(ctx, a.warm ? "rgba(255,245,230,0.35)" : "rgba(210,235,255,0.45)", () => rr(ctx, 4, 14, 32, 6, 2), 1.1);
    if (a.warm) { steam(ctx, 14, 12); steam(ctx, 27, 12); }
  },
  milkjar(ctx) {
    // a squat banana-milk jar with a little cap
    shape(ctx, "#ffe38a", () => { ctx.moveTo(15, 10); ctx.lineTo(25, 10); ctx.bezierCurveTo(33, 18, 33, 34, 27, 37); ctx.lineTo(13, 37); ctx.bezierCurveTo(7, 34, 7, 18, 15, 10); ctx.closePath(); });
    shape(ctx, "#2a9d8f", () => rr(ctx, 14.5, 5.5, 11, 5, 1.5), 1.1);
    shape(ctx, "#ffffff", () => rr(ctx, 12, 22, 16, 8, 2), 0.9);
    ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ell(ctx, 20, 26, 5, 1.8); ctx.fill();
  },
  chips(ctx, a) {
    // a puffy snack bag with crinkled ends
    shape(ctx, a.color || "#f28c28", () => { ctx.moveTo(9, 8); ctx.lineTo(31, 8); ctx.quadraticCurveTo(35, 22, 31, 36); ctx.lineTo(9, 36); ctx.quadraticCurveTo(5, 22, 9, 8); ctx.closePath(); });
    ctx.strokeStyle = INK; ctx.lineWidth = 1;
    ctx.beginPath(); for (let x = 9; x < 31; x += 3) { ctx.moveTo(x, 8); ctx.lineTo(x + 1.5, 11); } ctx.stroke();
    shape(ctx, "#fff3e0", () => ell(ctx, 20, 22, 8, 6), 0.9);
    shape(ctx, "#f4a261", () => { ctx.moveTo(15, 23); ctx.quadraticCurveTo(20, 15, 25, 21); ctx.quadraticCurveTo(21, 21, 19, 25); ctx.closePath(); }, 0.8);
  },
  togo(ctx, a) {
    // a paper to-go cup with a sleeve and a lid (drive-through)
    shape(ctx, "#fffaf2", () => { ctx.moveTo(12, 12); ctx.lineTo(28, 12); ctx.lineTo(26, 37); ctx.lineTo(14, 37); ctx.closePath(); });
    shape(ctx, a.sleeve || "#c98b5a", () => { ctx.moveTo(12.9, 19); ctx.lineTo(27.1, 19); ctx.lineTo(26.4, 28); ctx.lineTo(13.6, 28); ctx.closePath(); }, 1.2);
    shape(ctx, "#ffffff", () => rr(ctx, 10.5, 8.5, 19, 4, 1.8), 1.2);
    shape(ctx, "#ffffff", () => rr(ctx, 13, 6, 14, 3, 1.4), 1.2);
    steam(ctx, 20, 5);
  },
  bag(ctx, a) {
    // a paper takeaway bag, folded over, with a sticker
    shape(ctx, "#d9b38c", () => { ctx.moveTo(10, 14); ctx.lineTo(30, 14); ctx.lineTo(31, 37); ctx.lineTo(9, 37); ctx.closePath(); });
    shape(ctx, "#c99f74", () => rr(ctx, 10, 10, 20, 6, 1.5), 1.2);
    shape(ctx, a.sticker || "#f2b84b", () => circ(ctx, 20, 25, 4.5), 1.2);
    ctx.strokeStyle = "rgba(91, 64, 56, 0.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(14, 18); ctx.lineTo(14, 35); ctx.moveTo(26, 18); ctx.lineTo(26, 35); ctx.stroke();
  },
  glass(ctx, a) {
    shape(ctx, "rgba(220, 238, 250, 0.7)", () => rr(ctx, 12, 12, 16, 25, 3));
    ctx.fillStyle = a.liquid; ctx.fillRect(13, 17, 14, 19);
    if (a.bubbles) { ctx.fillStyle = "rgba(255,255,255,0.7)"; for (const [x, y] of [[16, 30], [22, 24], [18, 21], [24, 32]]) { ctx.beginPath(); circ(ctx, x, y, 1); ctx.fill(); } }
    shape(ctx, "#f6e27a", () => circ(ctx, 27, 14, 4), 1.2);
    ctx.strokeStyle = "#8fc7e8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(19, 13); ctx.lineTo(16, 3); ctx.stroke();
  },
  smoothie(ctx, a) {
    shape(ctx, a.liquid, () => { ctx.moveTo(12, 15); ctx.lineTo(28, 15); ctx.lineTo(26, 37); ctx.lineTo(14, 37); ctx.closePath(); });
    shape(ctx, "rgba(255,255,255,0.85)", () => { ctx.arc(20, 15, 8.5, Math.PI, 0); ctx.closePath(); }, 1.2);
    ctx.strokeStyle = "#f2c84b"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(21, 8); ctx.lineTo(24, 0); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px system-ui"; ctx.textAlign = "center"; ctx.fillText("?", 20, 30);
  },
  bowl(ctx, a) {
    const filling = {
      noodles: "#f6d36b", shoyu: "#a8683a", miso: "#d9862f", tonkotsu: "#f1e6cc", rice: "#f2c84b", salad: "#8cc477", tofu: "#e05d5d", veg: "#7bd389", spicy: "#d9341f", tangyuan: "#f6ecd9",
    }[a.food] || "#f6d36b";
    shape(ctx, filling, () => ell(ctx, 20, 21, 15, 4.5), 1.2);
    if (["noodles", "spicy", "shoyu", "miso", "tonkotsu"].includes(a.food)) {
      ctx.strokeStyle = "#fff2c0"; ctx.lineWidth = 1.2;
      for (const dx of [-8, -3, 2, 7]) { ctx.beginPath(); ctx.moveTo(20 + dx, 19); ctx.quadraticCurveTo(22 + dx, 22, 19 + dx, 24); ctx.stroke(); }
      shape(ctx, "#8b4a32", () => ell(ctx, 24, 20, 3.5, 1.8), 0.8);
    }
    if (a.food === "rice") { ctx.fillStyle = "#8cc477"; for (const [x, y] of [[15, 20], [24, 22], [20, 19]]) ctx.fillRect(x, y, 2, 2); ctx.fillStyle = "#e86a6a"; ctx.fillRect(18, 22, 2, 2); }
    if (a.food === "salad") { ctx.fillStyle = "#f6deb1"; ctx.fillRect(16, 19, 6, 3); ctx.fillStyle = "#e86a6a"; ctx.beginPath(); circ(ctx, 25, 20, 1.8); ctx.fill(); }
    if (a.food === "tangyuan") for (const [x, y] of [[13, 19], [20, 21], [27, 19], [17, 17], [24, 17]]) shape(ctx, "#ffffff", () => circ(ctx, x, y, 3.4), 0.9);
    if (a.food === "tofu") { ctx.fillStyle = "#fff6dc"; for (const [x, y] of [[14, 19], [20, 21], [25, 19]]) ctx.fillRect(x, y, 3.5, 3); }
    shape(ctx, a.food === "spicy" ? "#f2a65a" : "#ffffff", () => { ctx.moveTo(5, 21); ctx.quadraticCurveTo(6, 37, 20, 37); ctx.quadraticCurveTo(34, 37, 35, 21); ctx.closePath(); });
    ctx.fillStyle = "#8fc7e8"; ctx.fillRect(9, 28, 22, 2);
    if (a.food === "spicy") { ctx.font = "9px system-ui"; ctx.textAlign = "center"; ctx.fillText("🔥", 20, 14); }
    else steam(ctx, 20, 16);
  },
  plate(ctx, a) {
    shape(ctx, "#ffffff", () => ell(ctx, 20, 33, 16, 4.5));
    const f = a.food;
    if (f === "muffin") {
      shape(ctx, "#c98f5c", () => { ctx.moveTo(13, 32); ctx.lineTo(27, 32); ctx.lineTo(29, 22); ctx.lineTo(11, 22); ctx.closePath(); });
      shape(ctx, "#e3b37a", () => ell(ctx, 20, 21, 10, 7));
      ctx.fillStyle = "#5c5a9e"; for (const [x, y] of [[16, 19], [22, 18], [19, 23], [25, 22]]) { ctx.beginPath(); circ(ctx, x, y, 1.4); ctx.fill(); }
    } else if (f === "pie") { // a slice of pumpkin pie with cream
      shape(ctx, "#e8852e", () => { ctx.moveTo(8, 31); ctx.lineTo(32, 31); ctx.lineTo(30, 22); ctx.closePath(); });
      shape(ctx, "#d9a05b", () => rr(ctx, 7, 30, 26, 3, 1.5), 1);
      shape(ctx, "#ffffff", () => ell(ctx, 24, 23, 4, 2.6), 1);
    } else if (f === "noodles") { // a ball of fresh noodles (ramen kaedama)
      shape(ctx, "#f6d36b", () => ell(ctx, 20, 28, 10, 5), 1.1);
      ctx.strokeStyle = "#fff2c0"; ctx.lineWidth = 1.2;
      for (const dx of [-6, -2, 2, 6]) { ctx.beginPath(); ctx.moveTo(20 + dx, 25); ctx.quadraticCurveTo(22 + dx, 28, 19 + dx, 31); ctx.stroke(); }
    } else if (f === "dumplings") {
      for (const [x, y] of [[13, 30], [21, 31], [27, 29], [17, 27], [24, 26]]) {
        shape(ctx, "#fbf1dc", () => { ctx.arc(x, y, 4.5, Math.PI, 0); ctx.closePath(); }, 1.1);
      }
    } else if (f === "cheesecake" || f === "birthday") {
      shape(ctx, f === "birthday" ? "#fff6e8" : "#f6e3b0", () => { ctx.moveTo(10, 31); ctx.lineTo(30, 31); ctx.lineTo(30, 22); ctx.lineTo(10, 25); ctx.closePath(); });
      ctx.fillStyle = f === "birthday" ? "#f7a8bf" : "#d9a96b"; ctx.fillRect(10, 29, 20, 2);
      if (f === "birthday") {
        ctx.fillStyle = "#8fc7e8"; ctx.fillRect(19, 13, 2.5, 9);
        shape(ctx, "#f2c84b", () => ell(ctx, 20.2, 11, 2, 3), 0);
        ctx.fillStyle = "#e05d5d"; ctx.beginPath(); circ(ctx, 14, 24, 1.5); circ(ctx, 26, 23, 1.5); ctx.fill();
      } else shape(ctx, "#e05d5d", () => ell(ctx, 24, 21, 3, 2), 0.8);
    } else if (f === "cookies") {
      for (const [x, y] of [[13, 29], [22, 30], [28, 27], [18, 25]]) {
        shape(ctx, "#e3b37a", () => ell(ctx, x, y, 5, 3.5), 1.1);
        ctx.fillStyle = "#5a3d2b"; ctx.fillRect(x - 2, y - 1, 1.5, 1.5); ctx.fillRect(x + 1, y, 1.5, 1.5);
      }
      shape(ctx, "#f28c8c", () => { ctx.moveTo(20, 12); ctx.bezierCurveTo(14, 6, 10, 14, 20, 20); ctx.bezierCurveTo(30, 14, 26, 6, 20, 12); }, 1);
    } else if (f === "tacos") { // two small tacos with filling, cilantro and onion, and a lime wedge
      for (const [x, y] of [[14, 30], [25, 30]]) {
        shape(ctx, "#f4dca0", () => { ctx.arc(x, y, 7, Math.PI, 0); ctx.closePath(); }, 1.2);
        shape(ctx, a.filling || "#d9622b", () => ell(ctx, x, y - 3.5, 5, 2.4), 0.8);
        ctx.fillStyle = "#5fbf7a"; ctx.fillRect(x - 3, y - 6.5, 2, 1.5); ctx.fillRect(x + 1, y - 6, 2, 1.5);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 1, y - 6.5, 1.5, 1.5);
      }
      shape(ctx, "#8cc84b", () => { ctx.arc(31, 33, 3.5, Math.PI, 0); ctx.closePath(); }, 1);
    } else if (f === "quesadilla") {
      shape(ctx, "#f2d28b", () => { ctx.arc(20, 31, 12, Math.PI, 0); ctx.closePath(); });
      ctx.fillStyle = "#fff3b0"; ctx.fillRect(10, 29.5, 20, 1.5);
      ctx.fillStyle = "#c98f5c"; for (const [x, y] of [[15, 25], [22, 23], [26, 27]]) { ctx.beginPath(); circ(ctx, x, y, 1.2); ctx.fill(); }
    } else if (f === "burrito") {
      shape(ctx, "#f2dca8", () => rr(ctx, 7, 22, 26, 10, 5));
      shape(ctx, "#fff6e8", () => rr(ctx, 7, 23, 6, 8, 3), 1);
      ctx.fillStyle = "#c98f5c"; for (const x of [16, 22, 28]) ctx.fillRect(x, 23, 1.2, 8);
    } else if (f === "elote") { // corn on a stick with mayo, cheese and chili
      ctx.strokeStyle = "#c08a5a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(30, 33); ctx.lineTo(34, 37); ctx.stroke();
      shape(ctx, "#f6d04d", () => ell(ctx, 20, 25, 12, 5.5));
      ctx.fillStyle = "#fffaf0"; for (const x of [12, 17, 22, 27]) ctx.fillRect(x, 22, 3, 2);
      ctx.fillStyle = "#e05d5d"; for (const x of [14, 19, 25]) ctx.fillRect(x, 26, 1.5, 1.5);
    } else if (f === "roll") {
      shape(ctx, "#8cc477", () => ell(ctx, 20, 25, 9, 7));
      ctx.strokeStyle = "#fffaf2"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(20, 25, 4.5, 0.3, Math.PI * 1.7); ctx.stroke();
    } else if (f === "wagashi" || f === "sakura" || f === "warabi") {
      const balls = f === "wagashi" ? ["#f7c6d4", "#9cc27a"] : f === "sakura" ? ["#f7c6d4", "#f7c6d4"] : ["#e8d8a8", "#e8d8a8", "#e8d8a8"];
      balls.forEach((c, i) => shape(ctx, c, () => ell(ctx, 14 + i * (12 / Math.max(1, balls.length - 1)) * (balls.length > 2 ? 1 : 1), 27, 5.5, 4.5), 1.2));
      if (f === "sakura") { ctx.fillStyle = "#6fb466"; ctx.fillRect(11, 29, 8, 2); ctx.fillRect(23, 29, 8, 2); }
      if (f === "warabi") { ctx.fillStyle = "rgba(160, 120, 70, 0.5)"; for (let i = 0; i < 10; i++) ctx.fillRect(10 + i * 2, 24 + (i % 3), 1, 1); }
      if (f === "wagashi") shape(ctx, "#ffffff", () => rr(ctx, 27, 21, 6, 8, 2), 1);
    }
  },
  basket(ctx) {
    for (const [x, y] of [[14, 20], [22, 18], [27, 22], [18, 24]]) {
      shape(ctx, "#e05d5d", () => circ(ctx, x, y, 5), 1.1);
      ctx.fillStyle = "#6fb466"; ctx.fillRect(x - 1, y - 6, 2, 2.5);
    }
    shape(ctx, "#d9b38c", () => { ctx.moveTo(6, 24); ctx.lineTo(34, 24); ctx.lineTo(31, 37); ctx.lineTo(9, 37); ctx.closePath(); });
    ctx.strokeStyle = "#a8784f"; ctx.lineWidth = 1;
    for (const y of [28, 32]) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(32, y); ctx.stroke(); }
  },
  cone(ctx, a) {
    shape(ctx, "#e3b37a", () => { ctx.moveTo(13, 20); ctx.lineTo(27, 20); ctx.lineTo(20, 38); ctx.closePath(); });
    ctx.strokeStyle = "rgba(91,64,56,0.4)"; ctx.lineWidth = 1;
    for (const d of [24, 29]) { ctx.beginPath(); ctx.moveTo(14 + (d - 20) / 3, d); ctx.lineTo(26 - (d - 20) / 3, d); ctx.stroke(); }
    for (const [y, rx] of [[18, 9], [12, 7], [7, 4.5]]) shape(ctx, a.cream, () => ell(ctx, 20, y, rx, 4), 1.2);
  },
  teapot(ctx, a) {
    shape(ctx, a.color, () => ell(ctx, 20, 26, 12, 10));
    shape(ctx, a.color, () => rr(ctx, 16, 13, 8, 4, 2), 1.2);
    ctx.lineWidth = 1.6; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(31, 24); ctx.lineTo(37, 18); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, 18, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    steam(ctx, 36, 16);
  },
  doc(ctx, a) {
    shape(ctx, "#fffdf6", () => { ctx.moveTo(10, 5); ctx.lineTo(26, 5); ctx.lineTo(31, 10); ctx.lineTo(31, 37); ctx.lineTo(10, 37); ctx.closePath(); });
    ctx.fillStyle = "rgba(91, 64, 56, 0.35)";
    for (let y = 13; y < 30; y += 4) ctx.fillRect(13, y, y === 13 ? 10 : 15, 1.4);
    shape(ctx, a.accent, () => circ(ctx, 25, 31, 3.5), 1);
  },
  key(ctx) {
    shape(ctx, "#e8c26b", () => circ(ctx, 14, 16, 7));
    shape(ctx, "#fffdf6", () => circ(ctx, 14, 16, 2.5), 1);
    shape(ctx, "#e8c26b", () => rr(ctx, 19, 14, 16, 4, 1.5));
    shape(ctx, "#e8c26b", () => rr(ctx, 28, 17, 3, 5, 1), 1);
    shape(ctx, "#e8c26b", () => rr(ctx, 32, 17, 3, 4, 1), 1);
    shape(ctx, "#f28c8c", () => rr(ctx, 6, 24, 12, 9, 2), 1.2);
  },
  parcel(ctx) {
    shape(ctx, "#d9a96b", () => rr(ctx, 7, 14, 26, 22, 2));
    shape(ctx, "#e8c08a", () => { ctx.moveTo(7, 14); ctx.lineTo(13, 8); ctx.lineTo(39, 8); ctx.lineTo(33, 14); ctx.closePath(); });
    ctx.fillStyle = "#f6e3c0"; ctx.fillRect(18, 14, 4, 22);
    shape(ctx, "#ffffff", () => rr(ctx, 23, 26, 8, 6, 1), 0.8);
  },
  boba(ctx) {
    shape(ctx, "rgba(230, 243, 250, 0.9)", () => { ctx.moveTo(11, 11); ctx.lineTo(29, 11); ctx.lineTo(26, 37); ctx.lineTo(14, 37); ctx.closePath(); });
    shape(ctx, "#d9b38c", () => { ctx.moveTo(12, 16); ctx.lineTo(28, 16); ctx.lineTo(26, 36); ctx.lineTo(14, 36); ctx.closePath(); }, 0.5);
    ctx.fillStyle = "#3a2a26";
    for (const [x, y] of [[16, 33], [20, 34], [24, 33], [18, 30], [22, 30]]) { ctx.beginPath(); circ(ctx, x, y, 1.7); ctx.fill(); }
    shape(ctx, "#ffffff", () => ell(ctx, 20, 11, 10, 3), 1.2);
    shape(ctx, "#f28c8c", () => rr(ctx, 21, 2, 3, 14, 1), 1);
  },
  skewer(ctx, a) {
    ctx.strokeStyle = "#c9a27e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(8, 36); ctx.lineTo(32, 6); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const x = 12 + i * 5.6, y = 30 - i * 7;
      shape(ctx, a.ball, () => circ(ctx, x, y, 4.6), 1.1);
      if (a.glaze) { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); circ(ctx, x - 1.5, y - 1.5, 1.4); ctx.fill(); }
      if (a.sauce) { ctx.fillStyle = "#5b3420"; ctx.fillRect(x - 3, y - 2, 6, 1.6); ctx.fillStyle = "#9ed8ab"; ctx.fillRect(x - 1, y - 4, 2, 1.2); }
    }
  },
  churro(ctx) {
    shape(ctx, "#f6efe0", () => rr(ctx, 9, 22, 22, 14, 3));
    for (const [x, r] of [[15, -0.3], [21, 0], [27, 0.3]]) {
      ctx.save(); ctx.translate(x, 22); ctx.rotate(r);
      shape(ctx, "#d9a05b", () => rr(ctx, -2.5, -16, 5, 18, 2.5), 1.1);
      ctx.strokeStyle = "#b07a3a"; ctx.lineWidth = 0.8;
      for (const y of [-12, -7, -2]) { ctx.beginPath(); ctx.moveTo(-2, y); ctx.lineTo(2, y + 1); ctx.stroke(); }
      ctx.restore();
    }
    shape(ctx, "#5b3420", () => ell(ctx, 33, 32, 5, 3), 1);
  },
  sim(ctx) {
    shape(ctx, "#ffffff", () => { ctx.moveTo(8, 10); ctx.lineTo(28, 10); ctx.lineTo(33, 15); ctx.lineTo(33, 32); ctx.lineTo(8, 32); ctx.closePath(); });
    shape(ctx, "#2f5d8a", () => rr(ctx, 10, 12, 10, 4, 1), 0.6);
    shape(ctx, "#e8c26b", () => rr(ctx, 15, 19, 12, 10, 2), 1);
    ctx.strokeStyle = "#b8922f"; ctx.lineWidth = 0.8;
    for (const y of [22.5, 25.5]) { ctx.beginPath(); ctx.moveTo(15, y); ctx.lineTo(27, y); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(21, 19); ctx.lineTo(21, 29); ctx.stroke();
  },
  card(ctx) {
    shape(ctx, "#2f5d8a", () => rr(ctx, 4, 11, 32, 21, 3));
    ctx.fillStyle = "#1f3f60"; ctx.fillRect(5, 15, 30, 4);
    shape(ctx, "#e8c26b", () => rr(ctx, 8, 21, 7, 5, 1), 0.8);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 4; i++) ctx.fillRect(8 + i * 6.5, 28, 5, 1.6);
    shape(ctx, "#f2c84b", () => circ(ctx, 29, 23, 3), 0.6);
  },
  stamps(ctx) {
    shape(ctx, "#fffdf6", () => rr(ctx, 7, 8, 26, 28, 2));
    ["#e05d5d", "#8fc7e8", "#9ed8ab", "#f2c84b"].forEach((c, i) => {
      const x = 10 + (i % 2) * 12, y = 11 + Math.floor(i / 2) * 12;
      shape(ctx, c, () => rr(ctx, x, y, 9, 10, 1), 0.8);
      ctx.fillStyle = "#fff"; ctx.beginPath(); circ(ctx, x + 4.5, y + 5, 2); ctx.fill();
    });
  },
};

/** Draw a catalogue item, fitted into a size x size square at (x, y). */
export function drawThing(ctx, id, size, x = 0, y = 0) {
  const item = consumableById(id);
  if (!item) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 40, size / 40);
  setup(ctx);
  ART[item.art.kind]?.(ctx, item.art);
  ctx.restore();
}

/** A ready-made canvas with the item on it (2x for crisp screens). */
export function thingCanvas(id, cssSize, cls) {
  const c = document.createElement("canvas");
  c.width = c.height = cssSize * 2;
  c.style.width = c.style.height = `${cssSize}px`;
  if (cls) c.className = cls;
  drawThing(c.getContext("2d"), id, cssSize * 2);
  return c;
}
