// Painted backdrops for the conversation scenes: the wall behind the character, and the counter
// (or the sidewalk) in front. Everything is drawn in CSS pixels for a stage of size w x h.
// Layout rules: the goal card and the menu board sit on the left, the character in the middle,
// and the speech bubble at the top right, so the decorations mostly live in the lower right.
import { placeById } from "/shared/places.js";
import { kujiBoard } from "./kujiState.js";
import { KUJI_TIERS, KUJI_BOX } from "/shared/anime.js";

const LINE = "#6b4a3a";

// ---------------------------------------------------------------- helpers
function rr(ctx, x, y, w, h, r, fill, stroke, lw = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function circle(ctx, x, y, r, fill, stroke, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function cloud(ctx, x, y, s) {
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  for (const [dx, dy, r] of [[0, 0, 1], [0.9, -0.35, 1.2], [1.9, 0, 0.9], [1, 0.25, 1]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}
function stripes(ctx, x, y, w, h, every, color) {
  ctx.fillStyle = color;
  for (let sx = x; sx < x + w; sx += every) ctx.fillRect(sx, y, every / 2, h);
}
/** A window with a sky view; the scene's main bit of depth. */
function windowView(ctx, x, y, w, h, frame) {
  rr(ctx, x - 8, y - 8, w + 16, h + 16, 12, frame, LINE);
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#bfe6fa"); sky.addColorStop(1, "#eaf7ee");
  rr(ctx, x, y, w, h, 6, sky);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.clip();
  cloud(ctx, x + w * 0.2, y + h * 0.25, h * 0.09);
  ctx.fillStyle = "#a8d88c"; ctx.beginPath(); ctx.ellipse(x + w * 0.35, y + h * 1.05, w * 0.6, h * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8cc477"; ctx.beginPath(); ctx.ellipse(x + w * 0.95, y + h * 1.0, w * 0.45, h * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, x + w * 0.78, y + h * 0.62, h * 0.13, "#f6b8ca");
  ctx.restore();
  ctx.fillStyle = frame;
  ctx.fillRect(x + w / 2 - 4, y, 8, h);
  ctx.fillRect(x, y + h * 0.45 - 4, w, 8);
}
function pendant(ctx, x, y, r, shade) {
  ctx.strokeStyle = LINE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - r * 0.6); ctx.stroke();
  const glow = ctx.createRadialGradient(x, y + r * 0.3, 2, x, y + r * 0.3, r * 2.6);
  glow.addColorStop(0, "rgba(255, 236, 170, 0.55)"); glow.addColorStop(1, "rgba(255, 236, 170, 0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + r * 0.3, r * 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = shade; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
  circle(ctx, x, y + 3, r * 0.3, "#fff1b8");
}
function plant(ctx, x, y, s) {
  rr(ctx, x - s * 0.5, y - s * 0.7, s, s * 0.7, s * 0.12, "#e8a87c", LINE);
  ctx.fillStyle = "#79bd6e"; ctx.strokeStyle = LINE; ctx.lineWidth = 2.5;
  for (const [dx, dy, r] of [[-0.3, -1.05, 0.38], [0.3, -1.1, 0.4], [0, -1.45, 0.42]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
function mug(ctx, x, y, s, band) {
  rr(ctx, x - s / 2, y - s, s, s, s * 0.18, "#ffffff", LINE, 2.5);
  ctx.fillStyle = band; ctx.fillRect(x - s / 2 + 2, y - s * 0.62, s - 4, s * 0.2);
  ctx.strokeStyle = LINE; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x + s / 2 + s * 0.12, y - s * 0.52, s * 0.2, -Math.PI / 2, Math.PI / 2); ctx.stroke();
}
function shirt(ctx, x, y, s, color) {
  ctx.beginPath();
  ctx.moveTo(x - s * 0.25, y); ctx.lineTo(x - s * 0.5, y + s * 0.18); ctx.lineTo(x - s * 0.38, y + s * 0.36);
  ctx.lineTo(x - s * 0.3, y + s * 0.3); ctx.lineTo(x - s * 0.3, y + s); ctx.lineTo(x + s * 0.3, y + s);
  ctx.lineTo(x + s * 0.3, y + s * 0.3); ctx.lineTo(x + s * 0.38, y + s * 0.36); ctx.lineTo(x + s * 0.5, y + s * 0.18);
  ctx.lineTo(x + s * 0.25, y); ctx.quadraticCurveTo(x, y + s * 0.14, x - s * 0.25, y); ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
}

// ---------------------------------------------------------------- places
const COUNTER_Y = 0.7; // counter top, as a fraction of the stage height

const PLACES = {
  cafe: {
    back(ctx, w, h) {
      ctx.fillStyle = "#f8e6c8"; ctx.fillRect(0, 0, w, h);
      stripes(ctx, 0, 0, w, h, 46, "rgba(240, 214, 176, 0.45)");
      ctx.fillStyle = "#d9a877"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.strokeStyle = "rgba(107, 74, 58, 0.35)"; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 38) { ctx.beginPath(); ctx.moveTo(x, h * 0.56); ctx.lineTo(x, h * 0.76); ctx.stroke(); }
      ctx.fillStyle = "#b98457"; ctx.fillRect(0, h * 0.555, w, 6);
      const ww = Math.min(w * 0.22, 240);
      windowView(ctx, w * 0.7, h * 0.27, ww, h * 0.25, "#fff7ea");
      // a shelf of mugs under the window
      rr(ctx, w * 0.68, h * 0.53 + 4, ww + 30, 10, 4, "#b98457", LINE, 2.5);
      ["#f28c8c", "#8fc7e8", "#f2c84b", "#9ed8ab"].forEach((c, i) => mug(ctx, w * 0.7 + 18 + i * (ww / 4), h * 0.53 + 4, Math.min(h * 0.05, 26), c));
      pendant(ctx, w * 0.36, h * 0.13, Math.min(h * 0.05, 28), "#e9806e");
      pendant(ctx, w * 0.64, h * 0.11, Math.min(h * 0.05, 28), "#9ed8ab");
      plant(ctx, w * 0.95, h * 0.56, Math.min(h * 0.09, 50));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#f0c596", "#b97a4f");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // espresso machine
      rr(ctx, w * 0.12, y - s * 2.1, s * 2.2, s * 2.1, 10, "#7d7f93", LINE);
      rr(ctx, w * 0.12 + s * 0.3, y - s * 1.75, s * 1.6, s * 0.55, 6, "#babdd0", LINE, 2.5);
      circle(ctx, w * 0.12 + s * 0.6, y - s * 1.47, s * 0.12, "#f28c8c");
      mug(ctx, w * 0.12 + s * 1.1, y - 2, s * 0.6, "#f2c84b");
      // cake under a glass dome
      rr(ctx, w * 0.78 - s, y - s * 0.6, s * 2, s * 0.6, 6, "#ffffff", LINE, 2.5);
      rr(ctx, w * 0.78 - s * 0.75, y - s * 1.1, s * 1.5, s * 0.5, 6, "#f7c6d4", LINE, 2.5);
      circle(ctx, w * 0.78, y - s * 1.2, s * 0.12, "#e05d5d");
      ctx.strokeStyle = "rgba(150, 200, 230, 0.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w * 0.78, y - s * 0.6, s * 0.95, Math.PI, 0); ctx.stroke();
      mug(ctx, w * 0.9, y - 2, s * 0.7, "#8fc7e8");
    },
  },

  restaurant: {
    back(ctx, w, h) {
      ctx.fillStyle = "#fbe2d8"; ctx.fillRect(0, 0, w, h);
      // the kitchen hatch behind the waiter, with steam
      const kx = w * 0.3, kw = w * 0.4, ky = h * 0.2, kh = h * 0.3;
      rr(ctx, kx - 10, ky - 10, kw + 20, kh + 20, 12, "#a8583f", LINE);
      const kitchen = ctx.createLinearGradient(0, ky, 0, ky + kh);
      kitchen.addColorStop(0, "#f9d9c4"); kitchen.addColorStop(1, "#eec0a5");
      rr(ctx, kx, ky, kw, kh, 6, kitchen);
      ctx.fillStyle = "#d9a07c"; ctx.fillRect(kx, ky + kh * 0.55, kw, 6);
      for (const [fx, c] of [[0.18, "#7d7f93"], [0.82, "#e9806e"]]) {
        rr(ctx, kx + kw * fx - 22, ky + kh * 0.55 - 26, 44, 26, 6, c, LINE, 2.5);
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3;
        for (const d of [-8, 8]) {
          ctx.beginPath(); ctx.moveTo(kx + kw * fx + d, ky + kh * 0.55 - 32);
          ctx.bezierCurveTo(kx + kw * fx + d - 8, ky + kh * 0.3, kx + kw * fx + d + 8, ky + kh * 0.25, kx + kw * fx + d, ky + kh * 0.1); ctx.stroke();
        }
      }
      // a short noren curtain over the hatch
      const n = 5, nw = (kw + 20) / n;
      for (let i = 0; i < n; i++) rr(ctx, kx - 10 + i * nw + 2, ky - 12, nw - 4, kh * 0.28, 4, "#3d5a80", LINE, 2.5);
      ctx.font = `${Math.round(kh * 0.14)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🍜", kx + kw / 2, ky + kh * 0.12);
      // wood beam, wainscot and lanterns
      ctx.fillStyle = "#a8583f"; ctx.fillRect(0, h * 0.05, w, 12);
      ctx.fillStyle = "#e0a37a"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#a8583f"; ctx.fillRect(0, h * 0.555, w, 6);
      for (const x of [w * 0.2, w * 0.8, w * 0.93]) {
        const y = h * 0.2, r = Math.min(h * 0.055, 30);
        ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, h * 0.05); ctx.lineTo(x, y - r); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fillStyle = "#e05d5d"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.4, r, 0, 0, Math.PI * 2); ctx.stroke();
        rr(ctx, x - r * 0.35, y - r - 4, r * 0.7, 6, 2, "#f2c84b", LINE, 2);
        rr(ctx, x - r * 0.35, y + r - 2, r * 0.7, 6, 2, "#f2c84b", LINE, 2);
        ctx.strokeStyle = "#f2c84b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + r + 4); ctx.lineTo(x, y + r + 18); ctx.stroke();
      }
      plant(ctx, w * 0.9, h * 0.56, Math.min(h * 0.09, 50));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#f3d4a6", "#c98f5c");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // a bowl of noodles with steam
      ctx.beginPath(); ctx.arc(w * 0.2, y - s * 0.55, s * 0.9, 0, Math.PI); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#e05d5d"; ctx.fillRect(w * 0.2 - s * 0.8, y - s * 0.35, s * 1.6, 4);
      ctx.beginPath(); ctx.ellipse(w * 0.2, y - s * 0.55, s * 0.9, s * 0.22, 0, 0, Math.PI * 2); ctx.fillStyle = "#f6d36b"; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#c98f5c"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.2 + s * 0.2, y - s * 0.6); ctx.lineTo(w * 0.2 + s * 1.2, y - s * 1.6); ctx.moveTo(w * 0.2 + s * 0.4, y - s * 0.55); ctx.lineTo(w * 0.2 + s * 1.35, y - s * 1.5); ctx.stroke();
      // a teapot
      const tx = w * 0.8;
      ctx.beginPath(); ctx.ellipse(tx, y - s * 0.55, s * 0.75, s * 0.55, 0, 0, Math.PI * 2); ctx.fillStyle = "#8cc477"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      rr(ctx, tx - s * 0.2, y - s * 1.2, s * 0.4, s * 0.2, 4, "#8cc477", LINE, 2.5);
      ctx.beginPath(); ctx.moveTo(tx + s * 0.7, y - s * 0.6); ctx.lineTo(tx + s * 1.15, y - s * 0.95); ctx.stroke();
      mug(ctx, w * 0.9, y - 2, s * 0.55, "#e9806e");
    },
  },

  clothing: {
    back(ctx, w, h) {
      ctx.fillStyle = "#ece8fb"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(201, 193, 240, 0.45)";
      for (let y = 20; y < h * 0.56; y += 40) for (let x = (y / 40) % 2 ? 20 : 40; x < w; x += 40) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#c9c1f0"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#8f89cf"; ctx.fillRect(0, h * 0.555, w, 6);
      // a clothes rail across the back
      const ry = h * 0.2, s = Math.min(h * 0.12, 64);
      ctx.strokeStyle = LINE; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(w * 0.28, ry); ctx.lineTo(w * 0.98, ry); ctx.stroke();
      const colors = ["#ff8fa3", "#ffd166", "#7bd389", "#5ec8e5", "#c39bff", "#ffb86b", "#f7f7f2", "#ff8fa3"];
      let i = 0;
      for (let x = w * 0.32; x < w * 0.97; x += s * 0.78) {
        ctx.strokeStyle = LINE; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, ry + 4, 5, Math.PI, 0); ctx.stroke();
        shirt(ctx, x, ry + 8, s, colors[i++ % colors.length]);
      }
      // a tall mirror and a hat stand
      const mx = w * 0.84, my = h * 0.33;
      rr(ctx, mx, my, Math.min(w * 0.09, 90), h * 0.3, 40, "#cfeaf7", LINE);
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(mx + 20, my + 30); ctx.lineTo(mx + 40, my + 10); ctx.stroke();
      plant(ctx, w * 0.72, h * 0.56, Math.min(h * 0.08, 46));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#ffffff", "#b9b3ea");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // stacks of folded shirts
      ["#ffd166", "#7bd389", "#ff8fa3"].forEach((c, i) => rr(ctx, w * 0.14, y - (i + 1) * s * 0.32, s * 1.6, s * 0.32, 5, c, LINE, 2.5));
      ["#5ec8e5", "#c39bff"].forEach((c, i) => rr(ctx, w * 0.24, y - (i + 1) * s * 0.32, s * 1.6, s * 0.32, 5, c, LINE, 2.5));
      // a till
      const tx = w * 0.78;
      rr(ctx, tx - s, y - s * 0.9, s * 2, s * 0.9, 8, "#8f89cf", LINE);
      rr(ctx, tx - s * 0.6, y - s * 1.55, s * 1.2, s * 0.65, 6, "#e9e6fb", LINE, 2.5);
      ctx.fillStyle = "#5c5a9e"; ctx.font = `bold ${Math.round(s * 0.32)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🪙", tx, y - s * 1.22);
    },
  },

  matcha: {
    back(ctx, w, h) {
      ctx.fillStyle = "#f4ecd8"; ctx.fillRect(0, 0, w, h);
      // wooden beams and a light wood wainscot
      ctx.fillStyle = "#6b4f2e";
      ctx.fillRect(0, h * 0.04, w, 10);
      for (const x of [w * 0.33, w * 0.67]) ctx.fillRect(x - 5, 0, 10, h * 0.56);
      ctx.fillStyle = "#d9c49a"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#6b4f2e"; ctx.fillRect(0, h * 0.555, w, 6);
      // a noren curtain to the back room, behind the tea master
      const nx = w * 0.38, nw = w * 0.24, ny = h * 0.1, nh = h * 0.28;
      for (let i = 0; i < 3; i++) rr(ctx, nx + (i * nw) / 3 + 2, ny, nw / 3 - 4, nh, 4, "#3e5a3a", LINE, 2.5);
      circle(ctx, nx + nw / 2, ny + nh * 0.45, Math.min(nh * 0.22, 26), "#fbf6ea");
      ctx.fillStyle = "#3e5a3a"; ctx.font = `bold ${Math.round(Math.min(nh * 0.22, 26))}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("茶", nx + nw / 2, ny + nh * 0.46);
      // a round window with bamboo
      const rx = w * 0.8, ry = h * 0.3, rad = Math.min(h * 0.16, w * 0.09);
      circle(ctx, rx, ry, rad + 8, "#6b4f2e", LINE);
      ctx.save(); ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#e6f2d8"; ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
      for (const dx of [-0.5, 0, 0.45]) {
        ctx.fillStyle = "#8cc477"; ctx.fillRect(rx + dx * rad - 4, ry - rad, 8, rad * 2);
        ctx.fillStyle = "#6fa863";
        for (let k = 0; k < 4; k++) ctx.fillRect(rx + dx * rad - 5, ry - rad + k * rad * 0.55, 10, 3);
      }
      ctx.restore();
      // shelf of tea tins and bowls under the window
      rr(ctx, w * 0.68, h * 0.52, w * 0.28, 10, 4, "#6b4f2e", LINE, 2.5);
      ["#7fa35b", "#9cc27a", "#5f7d4a", "#c98b5a"].forEach((c, i) => {
        const x = w * 0.7 + i * w * 0.065, s = Math.min(h * 0.07, 34);
        rr(ctx, x, h * 0.52 - s, s * 0.7, s, 4, c, LINE, 2.5);
        rr(ctx, x + s * 0.1, h * 0.52 - s * 0.7, s * 0.5, s * 0.3, 3, "#fbf6ea");
      });
      // paper lanterns
      for (const x of [w * 0.26, w * 0.74]) {
        const y = h * 0.13, r = Math.min(h * 0.05, 26);
        ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, h * 0.04); ctx.lineTo(x, y - r); ctx.stroke();
        const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 2.5);
        glow.addColorStop(0, "rgba(255, 236, 170, 0.5)"); glow.addColorStop(1, "rgba(255, 236, 170, 0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fillStyle = "#fff8ea"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = "#d9c7a8"; ctx.lineWidth = 1.5;
        for (const dy of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.moveTo(x - r * 0.75, y + dy * r); ctx.lineTo(x + r * 0.75, y + dy * r); ctx.stroke(); }
      }
      plant(ctx, w * 0.95, h * 0.56, Math.min(h * 0.08, 46));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#e9dcb8", "#7a5a38");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // an iron kettle
      ctx.beginPath(); ctx.ellipse(w * 0.17, y - s * 0.55, s * 0.8, s * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = "#3d3a33"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = "#3d3a33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(w * 0.17, y - s * 1.1, s * 0.5, Math.PI, 0); ctx.stroke();
      // a tea bowl with bright matcha, and a bamboo whisk
      const bx = w * 0.27;
      ctx.beginPath(); ctx.arc(bx, y - s * 0.5, s * 0.6, 0, Math.PI); ctx.fillStyle = "#e8d8b8"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx, y - s * 0.5, s * 0.6, s * 0.16, 0, 0, Math.PI * 2); ctx.fillStyle = "#8cc477"; ctx.fill(); ctx.stroke();
      rr(ctx, bx + s * 0.8, y - s * 0.9, s * 0.3, s * 0.9, 4, "#e3c98f", LINE, 2.5);
      // a plate of wagashi
      const px = w * 0.8;
      ctx.beginPath(); ctx.ellipse(px, y - 6, s * 1.1, s * 0.25, 0, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
      ["#f7c6d4", "#9cc27a", "#fbf6ea"].forEach((c, i) => {
        ctx.beginPath(); ctx.ellipse(px + (i - 1) * s * 0.55, y - s * 0.35, s * 0.28, s * 0.24, 0, 0, Math.PI * 2);
        ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
      });
      mug(ctx, w * 0.92, y - 2, s * 0.6, "#7fa35b");
    },
  },

  post: {
    back(ctx, w, h) {
      ctx.fillStyle = "#fdf3e1"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#c8553d"; ctx.fillRect(0, h * 0.06, w, 10);
      ctx.fillStyle = "#f3dcc0"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#c8553d"; ctx.fillRect(0, h * 0.555, w, 6);
      // brass P.O. boxes behind the clerk
      const gx = w * 0.36, gy = h * 0.14, cols = 7, rows = 4, cw = (w * 0.28) / cols, ch = (h * 0.34) / rows;
      rr(ctx, gx - 8, gy - 8, cw * cols + 16, ch * rows + 16, 6, "#8b5e3c", LINE);
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        rr(ctx, gx + c * cw + 2, gy + r * ch + 2, cw - 4, ch - 4, 3, "#e8c26b", LINE, 1.5);
        circle(ctx, gx + c * cw + cw * 0.7, gy + r * ch + ch / 2, 2, "#5a3d2b");
      }
      // a clock and a stamp poster
      const cx = w * 0.74, cy = h * 0.17, cr = Math.min(h * 0.06, 30);
      circle(ctx, cx, cy, cr, "#ffffff", LINE, 4);
      ctx.strokeStyle = LINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - cr * 0.65); ctx.moveTo(cx, cy); ctx.lineTo(cx + cr * 0.45, cy + cr * 0.15); ctx.stroke();
      const pw = Math.min(w * 0.12, 120), ph = h * 0.26, ppx = w * 0.84, ppy = h * 0.26;
      rr(ctx, ppx, ppy, pw, ph, 6, "#b6dcf5", LINE);
      rr(ctx, ppx + pw * 0.2, ppy + ph * 0.2, pw * 0.6, ph * 0.5, 2, "#ffffff", "#c8553d", 3);
      ctx.font = `${Math.round(ph * 0.25)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("💌", ppx + pw / 2, ppy + ph * 0.45);
      // a shelf of parcels
      rr(ctx, w * 0.7, h * 0.5, w * 0.12, 10, 4, "#8b5e3c", LINE, 2.5);
      [[0.71, 0.05, "#d9a96b"], [0.76, 0.07, "#c9a27e"]].forEach(([x, sz, c]) => {
        const s = h * sz;
        rr(ctx, w * x, h * 0.5 - s, s * 1.3, s, 3, c, LINE, 2.5);
        ctx.fillStyle = "#f6e3c0"; ctx.fillRect(w * x + s * 0.55, h * 0.5 - s, s * 0.2, s);
      });
      plant(ctx, w * 0.95, h * 0.56, Math.min(h * 0.08, 46));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#f6e3c8", "#c8553d");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // a parcel scale with a box on it
      rr(ctx, w * 0.13, y - s * 0.3, s * 2, s * 0.3, 4, "#9aa0ad", LINE, 2.5);
      rr(ctx, w * 0.13 + s * 0.3, y - s * 1.2, s * 1.4, s * 0.9, 3, "#d9a96b", LINE, 2.5);
      ctx.fillStyle = "#f6e3c0"; ctx.fillRect(w * 0.13 + s * 0.9, y - s * 1.2, s * 0.2, s * 0.9);
      rr(ctx, w * 0.13 + s * 2.1, y - s * 0.6, s * 0.7, s * 0.5, 3, "#3a3a48", LINE, 2);
      ctx.fillStyle = "#9ed8ab"; ctx.font = `bold ${Math.round(s * 0.28)}px monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("1.5", w * 0.13 + s * 2.45, y - s * 0.35);
      // stamps and a pen pot
      for (let i = 0; i < 3; i++) rr(ctx, w * 0.76 + i * s * 0.45, y - s * 0.5, s * 0.38, s * 0.45, 2, ["#e05d5d", "#8fc7e8", "#9ed8ab"][i], LINE, 2);
      rr(ctx, w * 0.9, y - s * 0.8, s * 0.45, s * 0.8, 4, "#c8553d", LINE, 2.5);
      ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.9 + s * 0.15, y - s * 0.8); ctx.lineTo(w * 0.9 + s * 0.05, y - s * 1.3); ctx.stroke();
    },
  },

  apartments: {
    back(ctx, w, h) {
      ctx.fillStyle = "#f6efe6"; ctx.fillRect(0, 0, w, h);
      stripes(ctx, 0, 0, w, h * 0.56, 40, "rgba(230, 214, 190, 0.45)");
      ctx.fillStyle = "#c9a27e"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#7b6a58"; ctx.fillRect(0, h * 0.555, w, 6);
      // two flat doors with number plates behind the manager
      for (const [x, no] of [[w * 0.38, "101"], [w * 0.53, "102"]]) {
        const dw = w * 0.1, dh = h * 0.46, dy = h * 0.1;
        rr(ctx, x, dy, dw, dh, 6, "#c98f5c", LINE);
        rr(ctx, x + dw * 0.15, dy + dh * 0.1, dw * 0.7, dh * 0.35, 4, "#b87d4b", LINE, 2);
        circle(ctx, x + dw * 0.82, dy + dh * 0.6, 4, "#e8c26b", LINE, 1.5);
        rr(ctx, x + dw * 0.25, dy - 22, dw * 0.5, 18, 4, "#fff6e6", LINE, 2);
        ctx.fillStyle = "#6b4a3a"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(no, x + dw / 2, dy - 13);
      }
      // a notice board and a key rack
      const nx = w * 0.72, ny = h * 0.12, nw = Math.min(w * 0.14, 140), nh = h * 0.22;
      rr(ctx, nx, ny, nw, nh, 6, "#d9a96b", LINE);
      [["#fff1b8", 0.08, 0.12], ["#b6dcf5", 0.42, 0.1], ["#ffc2cf", 0.2, 0.5], ["#b9e8c8", 0.6, 0.48]].forEach(([c, fx, fy]) => {
        rr(ctx, nx + nw * fx, ny + nh * fy, nw * 0.32, nh * 0.34, 2, c, LINE, 1.5);
      });
      const kx = w * 0.72, ky = h * 0.4;
      rr(ctx, kx, ky, nw, 10, 3, "#7b6a58", LINE, 2);
      ["#f28c8c", "#8fc7e8", "#f2c84b", "#9ed8ab", "#c39bff"].forEach((c, i) => {
        const x = kx + 12 + i * (nw - 24) / 4;
        ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, ky + 10); ctx.lineTo(x, ky + 22); ctx.stroke();
        circle(ctx, x, ky + 27, 5, c, LINE, 1.5);
      });
      // mailboxes on the right
      const mx = w * 0.9, my = h * 0.3;
      for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) rr(ctx, mx + c * 34, my + r * 26, 30, 22, 3, "#d6dae3", LINE, 1.5);
      plant(ctx, w * 0.3, h * 0.56, Math.min(h * 0.09, 50));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#e8c9a3", "#8b6b48");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // a desk bell
      ctx.beginPath(); ctx.arc(w * 0.2, y - s * 0.2, s * 0.45, Math.PI, 0); ctx.fillStyle = "#e8c26b"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      rr(ctx, w * 0.2 - s * 0.6, y - s * 0.2, s * 1.2, s * 0.2, 3, "#9aa0ad", LINE, 2);
      circle(ctx, w * 0.2, y - s * 0.7, s * 0.08, "#e8c26b", LINE, 1.5);
      // a laptop and a key tray
      rr(ctx, w * 0.74, y - s * 0.9, s * 1.4, s * 0.85, 4, "#c9cde0", LINE, 2.5);
      rr(ctx, w * 0.74 - s * 0.15, y - s * 0.1, s * 1.7, s * 0.12, 3, "#9aa0ad", LINE, 2);
      rr(ctx, w * 0.88, y - s * 0.35, s * 1, s * 0.35, 4, "#7b6a58", LINE, 2);
      ["#f28c8c", "#8fc7e8"].forEach((c, i) => circle(ctx, w * 0.88 + s * (0.3 + i * 0.4), y - s * 0.45, s * 0.12, c, LINE, 1.5));
    },
  },

  market: {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#5b4b8a"); sky.addColorStop(0.6, "#e58f8f"); sky.addColorStop(1, "#ffd39a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      circle(ctx, w * 0.12, h * 0.14, h * 0.035, "#fff6c8");
      // houses in silhouette with lit windows
      const base = h * 0.6;
      [[0.0, 0.2, 0.3], [0.62, 0.16, 0.26], [0.8, 0.22, 0.34]].forEach(([x, bw, bh]) => {
        rr(ctx, w * x, base - h * bh, w * bw, h * bh, 6, "#4a3d6b", LINE);
        for (let k = 0; k < 3; k++) rr(ctx, w * x + w * bw * (0.15 + k * 0.28), base - h * bh * 0.7, w * bw * 0.14, h * bh * 0.18, 3, "#ffe08a", LINE, 1.5);
      });
      // the stall's striped canopy and its posts, behind the vendor
      const cx = w * 0.25, cw = w * 0.5, cy = h * 0.06, ch = h * 0.1;
      for (const px of [cx + 6, cx + cw - 14]) rr(ctx, px, cy + ch, 8, h * 0.6, 3, "#8b5e3c", LINE, 2.5);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#ffffff" : "#d1495b";
        ctx.fillRect(cx + (i * cw) / 8, cy, cw / 8 + 1, ch);
        ctx.beginPath(); ctx.arc(cx + ((i + 0.5) * cw) / 8, cy + ch, cw / 16, 0, Math.PI); ctx.fill();
      }
      ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch);
      // lanterns on a string
      ctx.strokeStyle = LINE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, h * 0.22); ctx.quadraticCurveTo(w * 0.5, h * 0.32, w, h * 0.22); ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const x = (w * i) / 8, y = h * 0.22 + Math.sin((i / 8) * Math.PI) * h * 0.075;
        ctx.fillStyle = "rgba(255, 241, 184, 0.35)"; ctx.beginPath(); ctx.arc(x, y + 16, 22, 0, Math.PI * 2); ctx.fill();
        rr(ctx, x - 11, y + 4, 22, 26, 10, ["#e0303f", "#f2c84b", "#f28c8c"][i % 3], LINE, 2);
      }
      ctx.fillStyle = "#3f3550"; ctx.fillRect(0, base, w, h - base);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#e8c9a3", "#c08a5a");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // trays of snacks and a sign
      [[0.12, "#e0303f"], [0.3, "#c98a4b"], [0.72, "#d9a05b"]].forEach(([x, c]) => {
        rr(ctx, w * x, y - s * 0.3, s * 1.8, s * 0.3, 4, "#9aa0ad", LINE, 2);
        for (let i = 0; i < 4; i++) circle(ctx, w * x + s * (0.3 + i * 0.4), y - s * 0.45, s * 0.16, c, LINE, 1.2);
      });
      rr(ctx, w * 0.86, y - s * 1.6, s * 1.4, s * 1.1, 6, "#33493f", LINE, 2.5);
      ctx.fillStyle = "#ffe08a"; ctx.font = `bold ${Math.round(s * 0.5)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🏮", w * 0.86 + s * 0.7, y - s * 1.05);
    },
  },

  bank: {
    back(ctx, w, h) {
      ctx.fillStyle = "#eef3f8"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2f5d8a"; ctx.fillRect(0, h * 0.06, w, 10);
      ctx.fillStyle = "#dde7f1"; ctx.fillRect(0, h * 0.56, w, h * 0.2);
      ctx.fillStyle = "#2f5d8a"; ctx.fillRect(0, h * 0.555, w, 6);
      // the bank's logo and a clock on the left
      const lx = w * 0.06, ly = h * 0.14, lw = Math.min(w * 0.16, 170), lh = h * 0.24;
      rr(ctx, lx, ly, lw, lh, 10, "#ffffff", LINE);
      circle(ctx, lx + lw / 2, ly + lh * 0.45, lh * 0.26, "#e8c26b", LINE);
      ctx.fillStyle = "#8a6a1f"; ctx.font = `bold ${Math.round(lh * 0.26)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("$", lx + lw / 2, ly + lh * 0.46);
      rr(ctx, lx + lw * 0.2, ly + lh * 0.82, lw * 0.6, 6, 3, "#2f5d8a");
      const cx = w * 0.3, cy = h * 0.2, cr = Math.min(h * 0.06, 30);
      circle(ctx, cx, cy, cr, "#ffffff", LINE, 4);
      ctx.strokeStyle = LINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - cr * 0.65); ctx.moveTo(cx, cy); ctx.lineTo(cx + cr * 0.45, cy + cr * 0.15); ctx.stroke();
      // the phone wall behind the clerk's right shoulder
      const px = w * 0.62, py = h * 0.12, pw = w * 0.3, ph = h * 0.38;
      rr(ctx, px, py, pw, ph, 10, "#dfe9f3", LINE);
      const colors = ["#8fc7e8", "#ffc2cf", "#b9e8c8", "#ffe08a", "#d9c6f2", "#ffffff"];
      for (let row = 0; row < 2; row++) {
        const sy = py + ph * (0.45 + row * 0.47);
        rr(ctx, px + 10, sy, pw - 20, 6, 3, "#9aa0ad", LINE, 2);
        for (let i = 0; i < 6; i++) {
          const fw = (pw - 40) / 6 * 0.62, fh = ph * 0.3, fx = px + 20 + i * (pw - 40) / 6;
          rr(ctx, fx, sy - fh - 2, fw, fh, 5, "#3a3a48", LINE, 2);
          rr(ctx, fx + 3, sy - fh + 3, fw - 6, fh - 12, 3, colors[(i + row) % 6]);
        }
      }
      // a "Welcome, new students!" banner
      rr(ctx, w * 0.36, h * 0.08, w * 0.22, h * 0.07, 8, "#ffe08a", LINE, 2.5);
      ctx.fillStyle = "#2f5d8a"; ctx.font = `bold ${Math.round(h * 0.03)}px system-ui`;
      ctx.fillText("🎓 📱 🏦", w * 0.47, h * 0.117);
      plant(ctx, w * 0.96, h * 0.56, Math.min(h * 0.08, 46));
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#e6edf5", "#2f5d8a");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // a glass partition with a gap at the bottom
      ctx.fillStyle = "rgba(214, 238, 247, 0.35)"; ctx.fillRect(w * 0.05, y - s * 3.2, w * 0.25, s * 2.6);
      ctx.fillStyle = "rgba(214, 238, 247, 0.35)"; ctx.fillRect(w * 0.7, y - s * 3.2, w * 0.25, s * 2.6);
      ctx.strokeStyle = "#8fb3e8"; ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.05, y - s * 3.2, w * 0.25, s * 2.6); ctx.strokeRect(w * 0.7, y - s * 3.2, w * 0.25, s * 2.6);
      // a card machine, a pen on a chain, a bowl of sweets
      rr(ctx, w * 0.16, y - s * 0.9, s * 0.8, s * 0.9, 5, "#3a3a48", LINE, 2.5);
      rr(ctx, w * 0.16 + s * 0.12, y - s * 0.78, s * 0.56, s * 0.3, 2, "#9ed8ab");
      ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * 0.3, y - 2); ctx.quadraticCurveTo(w * 0.32, y + 10, w * 0.35, y - 4); ctx.stroke();
      rr(ctx, w * 0.35, y - s * 0.18, s * 0.9, s * 0.14, 3, "#2f5d8a", LINE, 1.5);
      ctx.beginPath(); ctx.ellipse(w * 0.8, y - s * 0.25, s * 0.6, s * 0.3, 0, 0, Math.PI); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
      ["#f28c8c", "#ffe08a", "#8fc7e8"].forEach((c, i) => circle(ctx, w * 0.8 + (i - 1) * s * 0.3, y - s * 0.32, s * 0.14, c, LINE, 1.2));
    },
  },

  // Bom Records: walls of albums in pastel colours, a STARMILK comeback poster, fairy lights.
  albumstore: {
    back(ctx, w, h) {
      ctx.fillStyle = "#f7e8f2"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#9b5de5"; ctx.fillRect(0, h * 0.06, w, 8);
      const colors = ["#f15bb5", "#00bbf9", "#fee440", "#9b5de5", "#00f5d4", "#ff9f6b", "#2b3a8c"];
      for (let row = 0; row < 3; row++) {
        const y = h * (0.16 + row * 0.13);
        rr(ctx, w * 0.03, y + h * 0.085, w * 0.3, 7, 3, "#9b5de5", LINE, 2);
        for (let i = 0; i < 7; i++) rr(ctx, w * (0.04 + i * 0.041), y, w * 0.034, h * 0.085, 2, colors[(i + row * 2) % colors.length], LINE, 2);
      }
      // the comeback poster: five little stars and a paper comet
      const px = w * 0.66, py = h * 0.12, pw = Math.min(w * 0.24, 230), ph = h * 0.4;
      rr(ctx, px, py, pw, ph, 8, "#2b3a8c", LINE, 4);
      ctx.strokeStyle = "#fee440"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + pw * 0.15, py + ph * 0.75); ctx.quadraticCurveTo(px + pw * 0.5, py + ph * 0.55, px + pw * 0.78, py + ph * 0.25); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(px + pw * 0.78, py + ph * 0.18); ctx.lineTo(px + pw * 0.9, py + ph * 0.28); ctx.lineTo(px + pw * 0.72, py + ph * 0.32); ctx.closePath(); ctx.fill();
      ["#f15bb5", "#00bbf9", "#fee440", "#7b6cf6", "#00c2a8"].forEach((c, i) => circle(ctx, px + pw * (0.18 + i * 0.16), py + ph * 0.9, Math.min(pw * 0.05, 9), c, LINE, 2));
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(ph * 0.09)}px system-ui`; ctx.textAlign = "center"; ctx.fillText("STARMILK", px + pw / 2, py + ph * 0.14);
      // fairy lights
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, h * 0.03); ctx.quadraticCurveTo(w / 2, h * 0.09, w, h * 0.03); ctx.stroke();
      for (let i = 1; i < 16; i++) circle(ctx, (w / 16) * i, h * 0.03 + Math.sin((i / 16) * Math.PI) * h * 0.06, 4, ["#fee440", "#f7a8bf", "#a8e6ff"][i % 3], null);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#fdf6fb", "#9b5de5");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 40);
      // a stack of albums and a light stick
      ["#ff9f6b", "#2b3a8c", "#7fe0cf"].forEach((c, i) => rr(ctx, w * 0.16 + i * 6, y - s * (0.4 + i * 0.35), s * 1.2, s * 0.32, 3, c, LINE, 2));
      rr(ctx, w * 0.82, y - s * 1.3, s * 0.22, s * 1.3, 4, "#ffffff", LINE, 2);
      circle(ctx, w * 0.82 + s * 0.11, y - s * 1.5, s * 0.32, "#f15bb5", LINE, 2);
    },
  },

  // Dalbit 24: shelves of cup ramyeon with 1+1 stickers, a fridge glowing at the side, the till.
  kmart: {
    back(ctx, w, h) {
      ctx.fillStyle = "#eef6f6"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#00a6a6"; ctx.fillRect(0, h * 0.05, w, 10);
      ctx.fillStyle = "#ffb703"; ctx.fillRect(0, h * 0.05 + 10, w, 4);
      // shelves of cups and snack bags
      const cups = ["#e05d5d", "#ffb703", "#e05d5d", "#f28c28", "#2a9d8f", "#ffb703"];
      for (let row = 0; row < 3; row++) {
        const y = h * (0.2 + row * 0.14);
        rr(ctx, w * 0.02, y + h * 0.09, w * 0.5, 7, 3, "#c9d4dc", LINE, 2);
        for (let i = 0; i < 9; i++) {
          const x = w * (0.035 + i * 0.054);
          rr(ctx, x, y + h * 0.02, w * 0.04, h * 0.07, 3, "#fffaf2", LINE, 2);
          ctx.fillStyle = cups[(i + row) % cups.length]; ctx.fillRect(x + 2, y + h * 0.045, w * 0.04 - 4, h * 0.025);
        }
        // a 1+1 sticker on each shelf edge
        rr(ctx, w * (0.1 + row * 0.13), y + h * 0.085, 34, 16, 4, "#e63946", LINE, 2);
        ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("1+1", w * (0.1 + row * 0.13) + 17, y + h * 0.085 + 8);
      }
      // the drinks fridge
      const fx = w * 0.62, fw = Math.min(w * 0.3, 260);
      rr(ctx, fx, h * 0.14, fw, h * 0.5, 8, "#dfe8ee", LINE, 4);
      rr(ctx, fx + 10, h * 0.17, fw - 20, h * 0.44, 4, "#bfe4f5", LINE, 2);
      const drinks = ["#ffe38a", "#ffffff", "#2a9d8f", "#ffe38a", "#e05d5d", "#a8e6ff"];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        rr(ctx, fx + 18 + i * (fw - 36) / 6, h * (0.2 + r * 0.14), (fw - 36) / 6 - 6, h * 0.09, 4, drinks[(i + r) % 6], LINE, 1.5);
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(fx + 14, h * 0.17, 8, h * 0.44);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#d9d6cf", "#00a6a6");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 40);
      // the till with its screen, and a card reader
      rr(ctx, w * 0.72, y - s * 1.1, s * 1.4, s * 0.9, 5, "#3a3a48", LINE, 2);
      rr(ctx, w * 0.72 + 5, y - s * 1.05, s * 1.4 - 10, s * 0.6, 3, "#9ff0e8", null);
      rr(ctx, w * 0.2, y - s * 0.75, s * 0.5, s * 0.75, 4, "#2f2f3a", LINE, 2);
      rr(ctx, w * 0.2 + 4, y - s * 0.68, s * 0.5 - 8, s * 0.22, 2, "#7ee081", null);
    },
  },

  // The fan-sign table: a banner, flowers and the table in front of the member.
  fansign: {
    back(ctx, w, h) {
      ctx.fillStyle = "#fdeef7"; ctx.fillRect(0, 0, w, h);
      rr(ctx, w * 0.12, h * 0.05, w * 0.76, h * 0.14, 10, "#f15bb5", LINE, 4);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(h * 0.06)}px 'Apple SD Gothic Neo', system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("STARMILK 팬사인회 ♡", w / 2, h * 0.12);
      for (const [x, c] of [[0.07, "#f7a8bf"], [0.93, "#a8e6ff"]]) {
        rr(ctx, w * x - 10, h * 0.42, 20, h * 0.3, 6, "#7fb069", LINE, 2.5);
        for (let i = 0; i < 5; i++) circle(ctx, w * x + Math.cos(i * 1.3) * 18, h * 0.4 + Math.sin(i * 1.3) * 14, 12, c, LINE, 2);
      }
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc((i * 97) % w, (i * 53) % (h * 0.6) + h * 0.2, 3, 0, Math.PI * 2); ctx.fill(); }
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#ffffff", "#f15bb5");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 40);
      rr(ctx, w * 0.4, y - s * 0.3, s * 1.6, s * 0.25, 3, "#ff9f6b", LINE, 2); // an album being signed
      rr(ctx, w * 0.4 + s * 1.7, y - s * 0.9, s * 0.15, s * 0.8, 2, "#3a3a48", LINE, 1.5); // the pen
    },
  },

  // Tacos El Colibrí: Don Memo in the truck's hatch, papel picado above, the trompo and the grill behind him.
  tacotruck: {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#a9dcf7"); sky.addColorStop(1, "#fdf2e2");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      // the truck's yellow side and the hatch opening
      ctx.fillStyle = "#f6c445"; ctx.fillRect(0, h * 0.08, w, h);
      ctx.fillStyle = "#e0533d"; ctx.fillRect(0, h * 0.08, w, h * 0.05);
      const hx = w * 0.22, hw = w * 0.56, hy = h * 0.16, hh = h * 0.56;
      rr(ctx, hx, hy, hw, hh, 10, "#7a5a44", LINE, 4);
      // inside: the trompo (spit) for al pastor, a grill with steam, shelves
      const tx = hx + hw * 0.16, ty = hy + hh * 0.2;
      rr(ctx, tx - 4, ty - 10, 8, hh * 0.62, 3, "#8d99ae", LINE, 2);
      ctx.fillStyle = "#d9622b"; ctx.beginPath(); ctx.moveTo(tx - 22, ty); ctx.lineTo(tx + 22, ty); ctx.lineTo(tx + 14, ty + hh * 0.42); ctx.lineTo(tx - 14, ty + hh * 0.42); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
      circle(ctx, tx, ty - 12, 9, "#f2c84b", LINE, 2);
      rr(ctx, hx + hw * 0.64, hy + hh * 0.58, hw * 0.3, hh * 0.1, 4, "#3a3a48", LINE, 2);
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2;
      for (const sx of [0.7, 0.8, 0.9]) { const x0 = hx + hw * sx; ctx.beginPath(); ctx.moveTo(x0, hy + hh * 0.56); ctx.bezierCurveTo(x0 - 6, hy + hh * 0.48, x0 + 6, hy + hh * 0.42, x0, hy + hh * 0.34); ctx.stroke(); }
      // papel picado (paper banners) across the top
      const colors = ["#e05d5d", "#f2c84b", "#5fbf7a", "#5ec8e5", "#f4a6d7"];
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, h * 0.04); ctx.lineTo(w, h * 0.04); ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const fx = (w / 14) * i + 6, fw = w / 14 - 12;
        ctx.fillStyle = colors[i % 5]; ctx.beginPath(); ctx.moveTo(fx, h * 0.04); ctx.lineTo(fx + fw, h * 0.04); ctx.lineTo(fx + fw, h * 0.1); ctx.lineTo(fx + fw / 2, h * 0.085); ctx.lineTo(fx, h * 0.1); ctx.closePath(); ctx.fill();
      }
      // a hummingbird on the side, and a cactus in a pot
      const bx = w * 0.88, by = h * 0.3, bs = Math.min(h * 0.05, 26);
      ctx.fillStyle = "#3fae8f"; ctx.beginPath(); ctx.ellipse(bx, by, bs, bs * 0.55, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#e05d5d"; ctx.beginPath(); ctx.arc(bx + bs * 0.5, by - bs * 0.2, bs * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = LINE; ctx.beginPath(); ctx.moveTo(bx + bs * 0.8, by - bs * 0.2); ctx.lineTo(bx + bs * 1.7, by - bs * 0.1); ctx.stroke();
      ctx.fillStyle = "#5fbf7a"; ctx.beginPath(); ctx.ellipse(bx - bs * 0.2, by - bs * 0.6, bs * 0.9, bs * 0.3, -0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      rr(ctx, w * 0.06, h * 0.5, w * 0.08, h * 0.1, 6, "#c96a52", LINE, 2.5);
      rr(ctx, w * 0.085, h * 0.36, w * 0.03, h * 0.15, 8, "#5fbf7a", LINE, 2.5);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#d9d6cf", "#e0533d");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 40);
      // salsa bottles (green and red) and a basket of limes
      for (let i = 0; i < 4; i++) {
        const x = w * 0.6 + i * s * 0.75;
        rr(ctx, x, y - s * 1.1, s * 0.45, s * 1.1, 6, i % 2 ? "#e05d5d" : "#5fbf7a", LINE, 2);
        rr(ctx, x + s * 0.12, y - s * 1.35, s * 0.2, s * 0.28, 3, "#ffffff", LINE, 1.5);
      }
      rr(ctx, w * 0.2, y - s * 0.5, s * 1.4, s * 0.5, 8, "#c08a5a", LINE, 2.5);
      for (let i = 0; i < 4; i++) circle(ctx, w * 0.2 + s * (0.25 + i * 0.3), y - s * 0.55, s * 0.17, "#8cc84b", LINE, 1.5);
    },
  },

  // Maple Drive Coffee: at the pickup window (the crew member leans out of the window).
  drivethru: {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#a9dcf7"); sky.addColorStop(1, "#e6f1ea");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      // the kiosk wall around the window, the awning above it
      ctx.fillStyle = "#f3efe4"; ctx.fillRect(0, h * 0.1, w, h);
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? "#fff6e0" : "#2f6d5b"; ctx.fillRect((w / 12) * i, h * 0.02, w / 12 + 1, h * 0.09); }
      ctx.fillStyle = "#2f6d5b"; ctx.fillRect(0, h * 0.11, w, 6);
      // inside, through the window: shelves of cups and the espresso machine
      const wx = w * 0.3, ww = w * 0.4, wy = h * 0.18, wh = h * 0.55;
      rr(ctx, wx, wy, ww, wh, 8, "#e9e2d4", LINE, 4);
      rr(ctx, wx + ww * 0.05, wy + wh * 0.18, ww * 0.9, 8, 3, "#2f6d5b", LINE, 2);
      for (let i = 0; i < 7; i++) rr(ctx, wx + ww * (0.08 + i * 0.12), wy + wh * 0.18 - h * 0.05, ww * 0.07, h * 0.05, 3, ["#ffffff", "#2f6d5b", "#f2b84b"][i % 3], LINE, 2);
      rr(ctx, wx + ww * 0.62, wy + wh * 0.42, ww * 0.3, wh * 0.3, 6, "#8a8a96", LINE, 3);
      // a "pay here" sign and a little card reader by the window
      const sw = Math.min(w * 0.16, 150), sh = h * 0.12;
      rr(ctx, w * 0.06, h * 0.3, sw, sh, 8, "#2f6d5b", LINE, 3);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(sh * 0.32)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("💳 ☕", w * 0.06 + sw / 2, h * 0.3 + sh / 2);
      plant(ctx, w * 0.9, h * 0.62, Math.min(h * 0.07, 40));
    },
    front(ctx, w, h) {
      // the window frame and sill, then the edge of your car door at the bottom
      ctx.fillStyle = "#2f6d5b";
      ctx.fillRect(w * 0.27, h * 0.15, w * 0.035, h * 0.6);
      ctx.fillRect(w * 0.695, h * 0.15, w * 0.035, h * 0.6);
      counter(ctx, w, h, "#d9d6cf", "#2f6d5b");
      const y = h * 0.9;
      rr(ctx, -10, y, w + 20, h * 0.2, 18, "#e05d5d", LINE, 4);
      rr(ctx, w * 0.82, y - h * 0.08, w * 0.12, h * 0.09, 10, "#cfd6de", LINE, 3); // side mirror
    },
  },

  // Maple Drive Coffee: at the speaker box. Nobody to see: only the speaker post and the menu board.
  "drivethru-speaker": {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#a9dcf7"); sky.addColorStop(1, "#eef6f0");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      cloud(ctx, w * 0.2, h * 0.1, h * 0.035);
      cloud(ctx, w * 0.8, h * 0.16, h * 0.03);
      const base = h * 0.66;
      // the kiosk in the distance, then the asphalt
      rr(ctx, w * 0.02, base - h * 0.22, w * 0.2, h * 0.22, 6, "#f3efe4", LINE);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#fff6e0" : "#2f6d5b"; ctx.fillRect(w * 0.02 + (w * 0.2 / 6) * i, base - h * 0.24, w * 0.2 / 6 + 1, h * 0.035); }
      ctx.fillStyle = "#8d8b88"; ctx.fillRect(0, base, w, h - base);
      ctx.strokeStyle = "#f7f3e8"; ctx.lineWidth = 4; ctx.setLineDash([30, 24]);
      ctx.beginPath(); ctx.moveTo(0, base + (h - base) * 0.35); ctx.lineTo(w, base + (h - base) * 0.35); ctx.stroke(); ctx.setLineDash([]);
      // the big menu board on the right
      const bx = w * 0.62, by = h * 0.12, bw = w * 0.3, bh = h * 0.48;
      rr(ctx, bx + bw * 0.2, by + bh, 10, base - by - bh, 3, "#5a5a66", LINE, 2.5);
      rr(ctx, bx + bw * 0.75, by + bh, 10, base - by - bh, 3, "#5a5a66", LINE, 2.5);
      rr(ctx, bx, by, bw, bh, 10, "#2f6d5b", LINE, 4);
      rr(ctx, bx + bw * 0.05, by + bh * 0.06, bw * 0.9, bh * 0.14, 6, "#f2b84b", LINE, 2);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(bx + bw * 0.08, by + bh * (0.3 + i * 0.13), bw * 0.55, 5);
        ctx.fillStyle = "#f2b84b"; ctx.fillRect(bx + bw * 0.72, by + bh * (0.3 + i * 0.13), bw * 0.16, 5);
      }
      // the speaker post in the middle (where a person would stand)
      const px = w * 0.5, top = h * 0.3;
      rr(ctx, px - 7, top + h * 0.16, 14, base - top - h * 0.16 + 6, 4, "#5a5a66", LINE, 2.5);
      rr(ctx, px - w * 0.07, top, w * 0.14, h * 0.2, 14, "#2f6d5b", LINE, 4);
      rr(ctx, px - w * 0.05, top + h * 0.03, w * 0.1, h * 0.12, 8, "#22262c", LINE, 2.5);
      ctx.strokeStyle = "#5a6470"; ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) { const y = top + h * 0.03 + (h * 0.12 * i) / 6; ctx.beginPath(); ctx.moveTo(px - w * 0.045, y); ctx.lineTo(px + w * 0.045, y); ctx.stroke(); }
      circle(ctx, px + w * 0.055, top + h * 0.17, 5, "#7bd389", LINE, 2);
    },
    front(ctx, w, h) {
      // your car's dashboard and steering wheel
      const y = h * 0.84;
      rr(ctx, -10, y, w + 20, h * 0.3, 22, "#3a3a48", LINE, 4);
      ctx.strokeStyle = "#22262c"; ctx.lineWidth = Math.max(10, h * 0.025);
      ctx.beginPath(); ctx.arc(w * 0.3, h * 1.02, h * 0.17, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      rr(ctx, w * 0.82, y - h * 0.07, w * 0.12, h * 0.08, 10, "#cfd6de", LINE, 3);
    },
  },

  street: {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#a9dcf7"); sky.addColorStop(1, "#fdf2e2");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      cloud(ctx, w * 0.62, h * 0.12, h * 0.04);
      cloud(ctx, w * 0.86, h * 0.22, h * 0.03);
      // houses in the distance
      const base = h * 0.6;
      [["#fde2d8", "#e9806e", 0.02, 0.16, 0.26], ["#ebe8fb", "#9b97d9", 0.6, 0.15, 0.3], ["#f7e7d0", "#c98b5a", 0.78, 0.2, 0.22]].forEach(([wall, roof, x, bw, bh]) => {
        const bx = w * x, bwid = w * bw, bht = h * bh;
        rr(ctx, bx, base - bht, bwid, bht, 6, wall, LINE);
        ctx.beginPath(); ctx.moveTo(bx - 10, base - bht + 4); ctx.lineTo(bx + bwid / 2, base - bht - bht * 0.35); ctx.lineTo(bx + bwid + 10, base - bht + 4); ctx.closePath();
        ctx.fillStyle = roof; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
        for (let k = 0; k < 2; k++) rr(ctx, bx + bwid * (0.2 + k * 0.42), base - bht * 0.75, bwid * 0.2, bht * 0.25, 4, "#cfeaf7", LINE, 2.5);
      });
      // trees
      for (const [x, c] of [[0.48, "#79bd6e"], [0.97, "#f6b8ca"]]) {
        rr(ctx, w * x - 6, base - h * 0.12, 12, h * 0.12, 4, "#9a6b48", LINE, 2.5);
        circle(ctx, w * x, base - h * 0.17, h * 0.08, c, LINE);
      }
      // sidewalk
      ctx.fillStyle = "#f1e9da"; ctx.fillRect(0, base, w, h - base);
      ctx.strokeStyle = "#dcd2bf"; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x - 30, h); ctx.stroke(); }
      for (const y of [base + (h - base) * 0.35, base + (h - base) * 0.75]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = "#cfc4b0"; ctx.fillRect(0, base, w, 6);
      // the bus stop sign on its pole
      const px = w * 0.78;
      rr(ctx, px - 4, h * 0.3, 8, h * 0.6, 3, "#8d99ae", LINE, 2.5);
      circle(ctx, px, h * 0.27, Math.min(h * 0.06, 34), "#3d5a80", LINE);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(Math.min(h * 0.045, 26))}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("12", px, h * 0.272);
      // a bench
      rr(ctx, w * 0.86, h * 0.72, w * 0.12, 12, 4, "#c08a5a", LINE, 2.5);
      rr(ctx, w * 0.86, h * 0.64, w * 0.12, 10, 4, "#b07d4f", LINE, 2.5);
    },
    front() {},
  },
  // Kumomaru Hobby (Little Tokyo): shelves of goods, a "Lantern Fox Patrol" poster, the Ichiban Kuji board.
  animestore: {
    back(ctx, w, h) {
      ctx.fillStyle = "#eaf4fb"; ctx.fillRect(0, 0, w, h);
      const PAL = ["#f08a3e", "#e05d5d", "#7b6cf6", "#8a6a4a", "#5fd3b3"];
      // a garland of little flags along the top
      for (let i = 0, x = w * 0.25; x < w; i++, x += Math.max(w * 0.025, 16)) {
        ctx.beginPath(); ctx.moveTo(x, h * 0.012); ctx.lineTo(x + Math.max(w * 0.02, 13), h * 0.012); ctx.lineTo(x + Math.max(w * 0.01, 6.5), h * 0.05); ctx.closePath();
        ctx.fillStyle = PAL[i % 5]; ctx.fill();
      }
      // the shelves behind the clerk: plushies and acrylic stands, a lit figure case, badges and keychains
      const sx = w * 0.4, sw = w * 0.3, unit = (sw - 28) / 8; // (leaves room for the standee before the kuji board)
      const shelfY = r => h * (0.15 + r * 0.15);
      // the 新作入荷 (new arrivals) board over the shelves
      rr(ctx, sx + sw * 0.3, h * 0.07, sw * 0.4, h * 0.05, 4, "#ff6ec7", LINE, 2);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(h * 0.032)}px 'Hiragino Sans', system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("新作入荷！", sx + sw / 2, h * 0.095);
      for (let r = 0; r < 3; r++) rr(ctx, sx, shelfY(r) + h * 0.11, sw, 8, 3, "#3d6bb3", LINE, 2);
      for (let i = 0; i < 9; i++) {
        const x = sx + 14 + i * unit, c = PAL[i % 5], base = shelfY(0) + h * 0.11;
        if (i % 2 === 0) { // a plushie: round body, two ears, a face
          const rad = Math.min(h * 0.032, 16);
          for (const d of [-0.6, 0.6]) { ctx.beginPath(); ctx.moveTo(x + d * rad - 5, base - rad * 1.7); ctx.lineTo(x + d * rad, base - rad * 2.5); ctx.lineTo(x + d * rad + 5, base - rad * 1.7); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke(); }
          circle(ctx, x, base - rad, rad, c, LINE, 2);
          ctx.fillStyle = LINE; ctx.beginPath(); ctx.arc(x - rad * 0.35, base - rad * 1.1, 1.8, 0, Math.PI * 2); ctx.arc(x + rad * 0.35, base - rad * 1.1, 1.8, 0, Math.PI * 2); ctx.fill();
        } else { // an acrylic stand: a clear panel with a little figure on it
          rr(ctx, x - 9, base - h * 0.085, 18, h * 0.085, 3, "rgba(200,230,255,0.6)", LINE, 1.5);
          circle(ctx, x, base - h * 0.06, Math.min(h * 0.014, 7), c);
          rr(ctx, x - 5, base - h * 0.048, 10, h * 0.03, 3, c);
        }
        rr(ctx, x - 7, base + 9, 14, 7, 2, i % 2 ? "#ffd166" : "#ff9ecb", LINE, 1); // price tags
      }
      // the figure case: a glass box with three spotlights shining on the figures inside
      { const top = shelfY(1) + h * 0.015, bot = shelfY(1) + h * 0.11;
        for (let j = 0; j < 3; j++) {
          const cx = sx + sw * (0.2 + j * 0.3);
          const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, "rgba(255,250,200,0.8)"); g.addColorStop(1, "rgba(255,250,200,0)");
          ctx.beginPath(); ctx.moveTo(cx - 4, top); ctx.lineTo(cx + 4, top); ctx.lineTo(cx + sw * 0.11, bot); ctx.lineTo(cx - sw * 0.11, bot); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
          circle(ctx, cx, top + 2, 3, "#fff6c9");
          rr(ctx, cx - 8, bot - h * 0.065, 16, h * 0.065, 4, PAL[j * 2 % 5], LINE, 2); // a figure
          circle(ctx, cx, bot - h * 0.075, Math.min(h * 0.016, 8), "#fcd9bd", LINE, 1.5);
        }
        ctx.strokeStyle = "rgba(110,160,210,0.9)"; ctx.lineWidth = 2; ctx.strokeRect(sx + 4, top - 4, sw - 8, bot - top + 4);
      }
      // can badges and keychains on the bottom shelf, with price tags
      for (let i = 0; i < 9; i++) {
        const x = sx + 14 + i * unit, base = shelfY(2) + h * 0.11;
        if (i % 3 === 2) { ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, shelfY(2) + h * 0.02); ctx.lineTo(x, base - h * 0.05); ctx.stroke(); circle(ctx, x, base - h * 0.035, Math.min(h * 0.018, 9), PAL[i % 5], LINE, 1.5); }
        else circle(ctx, x, base - h * 0.035, Math.min(h * 0.03, 15), PAL[(i + 2) % 5], LINE, 2);
        rr(ctx, x - 7, base + 9, 14, 7, 2, i % 2 ? "#ffd166" : "#7ad7f0", LINE, 1);
      }
      // a life-size standee of Akari (the fox) peeking in at the right of the shelves
      { const bx = w * 0.728, by = h * 0.6, s2 = Math.min(h * 0.045, w * 0.017, 22);
        circle(ctx, bx, by - s2 * 3.1, s2, "#f08a3e", LINE, 2.5);
        for (const d of [-0.7, 0.7]) { ctx.beginPath(); ctx.moveTo(bx + d * s2 - 6, by - s2 * 3.8); ctx.lineTo(bx + d * s2, by - s2 * 4.6); ctx.lineTo(bx + d * s2 + 6, by - s2 * 3.8); ctx.closePath(); ctx.fillStyle = "#f08a3e"; ctx.fill(); ctx.stroke(); }
        rr(ctx, bx - s2 * 0.8, by - s2 * 2.2, s2 * 1.6, s2 * 2.2, 6, "#e05d5d", LINE, 2.5);
      }
      // the poster: an original cartoon fox with a lantern under the moon
      const px = w * 0.255, py = h * 0.12, pw = w * 0.13, ph = h * 0.36; // (left of the clerk, clear of the price card)
      rr(ctx, px, py, pw, ph, 6, "#2b2f6b", LINE);
      circle(ctx, px + pw * 0.75, py + ph * 0.18, pw * 0.1, "#fff6c9");
      circle(ctx, px + pw * 0.45, py + ph * 0.62, pw * 0.2, "#f08a3e", LINE, 2.5);
      for (const dx of [-0.12, 0.12]) { ctx.beginPath(); ctx.moveTo(px + pw * (0.45 + dx) - 8, py + ph * 0.5); ctx.lineTo(px + pw * (0.45 + dx * 1.4), py + ph * 0.38); ctx.lineTo(px + pw * (0.45 + dx) + 8, py + ph * 0.5); ctx.closePath(); ctx.fillStyle = "#f08a3e"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(px + pw * 0.78, py + ph * 0.62, pw * 0.07, pw * 0.09, 0, 0, Math.PI * 2); ctx.fillStyle = "#e05d5d"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(pw * 0.12)}px 'Hiragino Sans', system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("ちょうパト", px + pw / 2, py + ph * 0.9);
      // the Ichiban Kuji board: every prize with its picture, name and how many are left (live: kujiState.js)
      const kx = w * 0.755, ky = h * 0.07, kw = w * 0.23, kh = h * 0.5;
      const k = kujiBoard() || { left: { ...KUJI_BOX }, box: KUJI_BOX };
      rr(ctx, kx, ky, kw, kh, 6, "#fffbe8", LINE);
      rr(ctx, kx, ky, kw, kh * 0.14, 6, "#e05d5d", LINE);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(kh * 0.075)}px 'Hiragino Sans', system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("一番くじ", kx + kw / 2, ky + kh * 0.07);
      const TC = { a: "#d4a017", b: "#e05d5d", c: "#7b6cf6", d: "#5fd3b3", last: "#3a3048" };
      ["a", "b", "c", "d", "last"].forEach((t, i) => {
        const y = ky + kh * (0.23 + i * 0.16), r = Math.min(kh * 0.055, 15);
        circle(ctx, kx + kw * 0.12, y, r, TC[t], LINE, 2);
        ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(r * (t === "last" ? 0.8 : 1.15))}px system-ui`; ctx.textAlign = "center";
        ctx.fillText(t === "last" ? "L" : t.toUpperCase(), kx + kw * 0.12, y + 1);
        ctx.font = `${Math.round(r * 1.3)}px system-ui`; ctx.fillText(KUJI_TIERS[t].icon, kx + kw * 0.29, y + 1);
        ctx.fillStyle = "#3a3048"; ctx.textAlign = "left"; ctx.font = `bold ${Math.round(kh * 0.048)}px 'Hiragino Sans', system-ui`;
        ctx.fillText(KUJI_TIERS[t].name.ja.replace(/^\S+\s/, ""), kx + kw * 0.38, y - r * 0.45, kw * 0.58);
        ctx.fillStyle = "#8a5a3a"; ctx.font = `${Math.round(kh * 0.042)}px 'Hiragino Sans', system-ui`;
        ctx.fillText(t === "last" ? "最後の1枚に" : `残り ${k.left[t]} / ${k.box[t]}`, kx + kw * 0.38, y + r * 0.6, kw * 0.58);
      });
      ctx.textAlign = "center";
      ctx.fillStyle = "#cfe3f2"; ctx.fillRect(0, h * 0.6, w, h * 0.12);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#dbe9ff", "#3d6bb3");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // the kuji ticket box and a tray of blind boxes
      rr(ctx, w * 0.16 - s * 0.7, y - s * 1.1, s * 1.4, s * 1.1, 5, "#e05d5d", LINE, 2.5);
      rr(ctx, w * 0.16 - s * 0.35, y - s * 1.16, s * 0.7, s * 0.12, 2, "#2b2238", LINE, 1.5);
      for (let i = 0; i < 4; i++) rr(ctx, w * 0.76 + i * s * 0.5, y - s * 0.6, s * 0.42, s * 0.6, 3, ["#f08a3e", "#7b6cf6", "#5fd3b3", "#e05d5d"][i], LINE, 2);
    },
  },
  // Hoshimaru Ramen (Little Tokyo): wooden menu tags in Japanese, the noren to the kitchen, steaming stock pots.
  ramen: {
    back(ctx, w, h) {
      ctx.fillStyle = "#f4e4cc"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#3a3030"; ctx.fillRect(0, h * 0.05, w, 12);
      // the kitchen opening with a red noren, pots and steam behind it
      const kx = w * 0.34, kw = w * 0.32, ky = h * 0.16, kh = h * 0.4;
      rr(ctx, kx - 8, ky - 8, kw + 16, kh + 16, 8, "#3a3030", LINE);
      rr(ctx, kx, ky, kw, kh, 4, "#c9b8a0");
      for (const fx of [0.25, 0.75]) {
        const px = kx + kw * fx, py = ky + kh * 0.95, r = kw * 0.16;
        rr(ctx, px - r, py - r * 1.3, r * 2, r * 1.3, 6, "#b7c3cc", LINE, 2.5);
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3;
        for (const d of [-r * 0.4, r * 0.4]) {
          ctx.beginPath(); ctx.moveTo(px + d, py - r * 1.4);
          ctx.bezierCurveTo(px + d - 10, py - r * 2.2, px + d + 10, py - r * 2.6, px + d, py - r * 3.2); ctx.stroke();
        }
      }
      const n = 3, nw = (kw + 16) / n;
      for (let i = 0; i < n; i++) rr(ctx, kx - 8 + i * nw + 2, ky - 10, nw - 4, kh * 0.42, 4, "#c0392b", LINE, 2.5);
      ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(Math.min(kh * 0.16, 34))}px 'Hiragino Mincho ProN', 'Yu Mincho', serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ["ら", "ー", "麺"].forEach((ch, i) => ctx.fillText(ch, kx - 8 + i * nw + nw / 2, ky + kh * 0.14));
      // wooden menu tags (in Japanese, like the real thing)
      const tags = ["醤油", "味噌", "とんこつ", "替玉", "餃子", "ライス"];
      const tw = Math.min(w * 0.045, 34), th = Math.min(h * 0.3, 170);
      ctx.font = `bold ${Math.round(tw * 0.62)}px 'Hiragino Mincho ProN', 'Yu Mincho', serif`;
      tags.forEach((t, i) => {
                const x = w * 0.69 + i * (tw + 6), y = h * 0.14; // (the left side is where the menu card goes)
        rr(ctx, x, y, tw, th, 3, "#f6deb1", LINE, 2);
        ctx.fillStyle = "#3a3030";
        [...t].forEach((ch, k) => ctx.fillText(ch, x + tw / 2, y + tw * 0.7 + k * tw * 0.78));
      });
      // a red lantern at each side
      for (const x of [w * 0.04, w * 0.96]) {
        const y = h * 0.52, r = Math.min(h * 0.05, 28);
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fillStyle = "#d63a2f"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
        rr(ctx, x - r * 0.4, y - r - 4, r * 0.8, 6, 2, "#2b2238", LINE, 2);
        rr(ctx, x - r * 0.4, y + r - 2, r * 0.8, 6, 2, "#2b2238", LINE, 2);
      }
      ctx.fillStyle = "#c9a57a"; ctx.fillRect(0, h * 0.6, w, h * 0.12);
    },
    front(ctx, w, h) {
      counter(ctx, w, h, "#e3c08f", "#8a5a3a");
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.07, 42);
      // a bowl of tonkotsu with chashu, egg and nori; a ticket on the counter
      ctx.beginPath(); ctx.arc(w * 0.2, y - s * 0.55, s * 0.9, 0, Math.PI); ctx.fillStyle = "#2b2238"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(w * 0.2, y - s * 0.55, s * 0.9, s * 0.22, 0, 0, Math.PI * 2); ctx.fillStyle = "#f1e6cc"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(w * 0.2 + s * 0.3, y - s * 0.58, s * 0.22, s * 0.1, 0, 0, Math.PI * 2); ctx.fillStyle = "#c98a5a"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.2 - s * 0.25, y - s * 0.58, s * 0.16, s * 0.08, 0, 0, Math.PI * 2); ctx.fillStyle = "#f2c84b"; ctx.fill();
      ctx.fillStyle = "#1f3a2a"; ctx.fillRect(w * 0.2 - s * 0.05, y - s * 1.2, s * 0.22, s * 0.6);
      rr(ctx, w * 0.8 - s * 0.5, y - s * 0.3, s, s * 0.45, 3, "#fffbe8", LINE, 2);
      ctx.fillStyle = "#3a3030"; ctx.font = `bold ${Math.round(s * 0.24)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("食券", w * 0.8, y - s * 0.08);
    },
  },
  // Little Tokyo's street (Mrs. Mori's sweets shop): shopfronts with noren, red lanterns, cherry trees.
  ltstreet: {
    back(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, "#a9dcf7"); sky.addColorStop(1, "#fdf2e2");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      cloud(ctx, w * 0.7, h * 0.1, h * 0.035);
      const base = h * 0.6;
      [["#f3e6cf", "#5a4632", "#3d5a99", 0.02, 0.3], ["#e6f2fb", "#3d6bb3", "#7ad7f0", 0.64, 0.34]].forEach(([wall, roof, noren, x, bw]) => {
        const bx = w * x, bwid = w * bw, bht = h * 0.32;
        rr(ctx, bx, base - bht, bwid, bht, 4, wall, LINE);
        rr(ctx, bx - 8, base - bht - 14, bwid + 16, 20, 4, roof, LINE);
        for (let k = 0; k < 3; k++) rr(ctx, bx + bwid * 0.3 + k * bwid * 0.14, base - bht + 10, bwid * 0.12, bht * 0.32, 3, noren, LINE, 2);
        rr(ctx, bx + bwid * 0.3, base - bht * 0.45, bwid * 0.4, bht * 0.45, 3, "#5a4a6a", LINE, 2.5);
      });
      // red lanterns on a wire
      ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.08); ctx.quadraticCurveTo(w / 2, h * 0.16, w, h * 0.08); ctx.stroke();
      for (let i = 1; i < 8; i++) {
        const x = (w * i) / 8, y = h * 0.08 + Math.sin((i / 8) * Math.PI) * h * 0.08 + 14, r = Math.min(h * 0.035, 20);
        ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fillStyle = "#d63a2f"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
      }
      for (const x of [0.45, 0.55]) {
        rr(ctx, w * x - 6, base - h * 0.12, 12, h * 0.12, 4, "#9a6b48", LINE, 2.5);
        circle(ctx, w * x, base - h * 0.19, h * 0.09, "#f6b8ca", LINE);
      }
      ctx.fillStyle = "#e3d6c0"; ctx.fillRect(0, base, w, h - base);
      ctx.strokeStyle = "#cbbca4"; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 50) { ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x - 25, h); ctx.stroke(); }
      ctx.fillStyle = "#9a8d78"; ctx.fillRect(0, base, w, 5);
    },
    front() {},
  },
};

function counter(ctx, w, h, top, front) {
  const y = h * COUNTER_Y;
  ctx.fillStyle = "rgba(60, 40, 30, 0.12)"; ctx.fillRect(0, y - 6, w, 8);
  rr(ctx, -10, y, w + 20, h * 0.07, 10, top, LINE);
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(0, y + 5, w, 4);
  ctx.fillStyle = front; ctx.fillRect(0, y + h * 0.07, w, h);
  ctx.strokeStyle = "rgba(60, 40, 30, 0.2)"; ctx.lineWidth = 2;
  for (let x = 30; x < w; x += 70) { ctx.beginPath(); ctx.moveTo(x, y + h * 0.07); ctx.lineTo(x, h); ctx.stroke(); }
  ctx.strokeStyle = LINE; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, y + h * 0.07); ctx.lineTo(w, y + h * 0.07); ctx.stroke();
}

/** Conversation backdrops: places/<id>.js → dialogue { art, counter, outdoor }. */
const dialogueOf = place => placeById(place)?.dialogue || {};
const OUTDOOR_ART = new Set(["drivethru-speaker"]); // backdrops that aren't a place of their own
export const hasCounter = place => dialogueOf(place).counter !== false;

/** Where the character stands: { top, height } as fractions of the stage height. */
export function npcPlacement(place) {
  // Indoors the counter hides the legs; outside you see the whole character.
  return hasCounter(place) ? { top: 0.12, unitScale: 0.58 / 95 } : { top: 0.2, unitScale: 0.72 / 132 };
}

const artOf = place => PLACES[dialogueOf(place).art || place] || PLACES.cafe;
export function drawBack(ctx, place, w, h) { artOf(place).back(ctx, w, h); }
export function drawFront(ctx, place, w, h) { artOf(place).front(ctx, w, h); }

/**
 * Holiday touches inside a conversation scene, drawn over the backdrop: a garland of red lanterns
 * and a 福 for Lunar New Year, autumn leaves and a pumpkin for Thanksgiving, and rain (outdoors)
 * or an umbrella stand (indoors) when it's raining.
 */
export function drawEventOverlay(ctx, place, events, w, h) {
  if (!events?.length) return;
  const outdoor = !hasCounter(place) || Boolean(dialogueOf(place).outdoor) || OUTDOOR_ART.has(place);
  if (events.includes("lunar_new_year")) {
    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w * 0.3, h * 0.035); ctx.quadraticCurveTo(w * 0.5, h * 0.09, w * 0.7, h * 0.035); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const x = w * (0.34 + i * 0.08), y = h * 0.035 + Math.sin(((i + 0.5) / 5) * Math.PI) * h * 0.045;
      ctx.fillStyle = "rgba(255, 241, 184, 0.4)"; ctx.beginPath(); ctx.arc(x, y + 14, 18, 0, Math.PI * 2); ctx.fill();
      rr(ctx, x - 10, y + 2, 20, 24, 9, "#d62f2f", LINE, 2);
      ctx.fillStyle = "#f2c84b"; ctx.fillRect(x - 6, y, 12, 3); ctx.fillRect(x - 6, y + 25, 12, 3);
    }
    const fx = w * 0.06, fy = h * 0.58, fs = Math.min(h * 0.06, 34);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.PI / 4);
    rr(ctx, -fs / 2, -fs / 2, fs, fs, 3, "#d62f2f", LINE, 2.5);
    ctx.restore();
    ctx.fillStyle = "#f2c84b"; ctx.font = `bold ${Math.round(fs * 0.6)}px 'PingFang SC', serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("福", fx, fy + 1);
  }
  if (events.includes("thanksgiving")) {
    const colors = ["#e8852e", "#d9534f", "#f2c84b", "#c9732b"];
    ctx.strokeStyle = "#8b5e3c"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.02); ctx.quadraticCurveTo(w * 0.15, h * 0.08, w * 0.3, h * 0.02); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const x = (w * 0.3 * (i + 0.5)) / 8, y = h * 0.02 + Math.sin(((i + 0.5) / 8) * Math.PI) * h * 0.06;
      ctx.save(); ctx.translate(x, y + 8); ctx.rotate((i % 2 ? 0.5 : -0.5));
      ctx.fillStyle = colors[i % 4]; ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (!outdoor) { // a little pumpkin at the end of the counter
      const y = h * COUNTER_Y + 4, s = Math.min(h * 0.06, 36), x = w * 0.62;
      ctx.beginPath(); ctx.ellipse(x, y - s * 0.45, s * 0.7, s * 0.48, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e8852e"; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y - s * 0.45, s * 0.25, s * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
      rr(ctx, x - 2, y - s * 1.05, 4, s * 0.2, 2, "#6b8f3a", LINE, 1.5);
    }
  }
  if (events.includes("rain")) {
    if (outdoor) {
      ctx.fillStyle = "rgba(80, 98, 122, 0.18)"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(225, 236, 246, 0.7)"; ctx.lineWidth = 1.5;
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 160; i++) {
        const x = rnd() * w, y = rnd() * h;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); ctx.stroke();
      }
    } else { // an umbrella stand with a wet umbrella by the door
      const s = Math.min(h * 0.08, 44), x = w * 0.9, y = h * COUNTER_Y - 4;
      rr(ctx, x, y - s * 0.9, s * 0.8, s * 0.9, 5, "#8fa8c8", LINE, 2.5);
      ctx.strokeStyle = LINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x + s * 0.4, y - s * 0.8); ctx.lineTo(x + s * 0.5, y - s * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s * 0.5, y - s * 2.1); ctx.lineTo(x + s * 0.15, y - s * 1.2); ctx.lineTo(x + s * 0.85, y - s * 1.2); ctx.closePath();
      ctx.fillStyle = "#e05d5d"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8fc7e8";
      for (const [dx, dy] of [[0.2, 0.05], [0.7, 0.1], [0.45, 0.2]]) { ctx.beginPath(); ctx.ellipse(x + s * dx, y + s * dy, 5, 2, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}
