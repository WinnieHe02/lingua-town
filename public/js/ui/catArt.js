// Mango, the orange cat: drawn on a 2D canvas (used for the poster and for the cat in town).
// pose: "sit" (poster, in town) | "loaf" (carried / resting).

/** Draw Mango centred at (cx, cy) with height ~ 100 * s. */
export function drawCat(ctx, cx, cy, s = 1, { pose = "sit", blink = false } = {}) {
  const ORANGE = "#f39a3d", DARK = "#d8741f", LIGHT = "#ffd9a8", INK = "#5a3a22";
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // tail (curled round the side)
  ctx.beginPath();
  ctx.moveTo(22, 38);
  ctx.bezierCurveTo(52, 40, 54, 8, 40, 0);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = ORANGE;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;

  // body
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  if (pose === "loaf") ctx.ellipse(0, 30, 34, 18, 0, 0, Math.PI * 2);
  else ctx.ellipse(0, 22, 26, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // belly
  ctx.fillStyle = LIGHT;
  ctx.beginPath();
  ctx.ellipse(0, pose === "loaf" ? 34 : 28, 13, pose === "loaf" ? 9 : 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // paws
  if (pose === "sit") {
    for (const px of [-10, 10]) {
      ctx.fillStyle = LIGHT;
      ctx.beginPath();
      ctx.ellipse(px, 46, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // head
  const hy = pose === "loaf" ? 2 : -14;
  ctx.fillStyle = ORANGE;
  for (const side of [-1, 1]) { // ears
    ctx.beginPath();
    ctx.moveTo(side * 22, hy - 8);
    ctx.lineTo(side * 24, hy - 32);
    ctx.lineTo(side * 6, hy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffb3a7";
    ctx.beginPath();
    ctx.moveTo(side * 20, hy - 12);
    ctx.lineTo(side * 21, hy - 26);
    ctx.lineTo(side * 10, hy - 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ORANGE;
  }
  ctx.beginPath();
  ctx.ellipse(0, hy, 26, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // stripes
  ctx.strokeStyle = DARK;
  for (const [x1, y1, x2, y2] of [[-6, hy - 20, -4, hy - 12], [0, hy - 21, 0, hy - 12], [6, hy - 20, 4, hy - 12]]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.strokeStyle = INK;
  // eyes
  if (blink) {
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.arc(ex, hy - 1, 4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  } else {
    ctx.fillStyle = INK;
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.ellipse(ex, hy - 1, 3.6, 4.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#fff";
    for (const ex of [-10, 10]) { ctx.beginPath(); ctx.arc(ex + 1.2, hy - 2.6, 1.3, 0, Math.PI * 2); ctx.fill(); }
  }
  // cheeks, nose, mouth, whiskers
  ctx.fillStyle = "rgba(255, 120, 120, .45)";
  for (const ex of [-16, 16]) { ctx.beginPath(); ctx.ellipse(ex, hy + 7, 5, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#e0707a";
  ctx.beginPath(); ctx.moveTo(-3, hy + 4); ctx.lineTo(3, hy + 4); ctx.lineTo(0, hy + 7); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, hy + 7); ctx.quadraticCurveTo(-3, hy + 11, -6, hy + 9); ctx.moveTo(0, hy + 7); ctx.quadraticCurveTo(3, hy + 11, 6, hy + 9); ctx.stroke();
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 14, hy + 4); ctx.lineTo(side * 32, hy + 1); ctx.moveTo(side * 14, hy + 7); ctx.lineTo(side * 31, hy + 9); ctx.stroke();
  }
  // blue collar with a bell
  ctx.lineWidth = 3;
  ctx.fillStyle = "#4f86d9";
  ctx.beginPath();
  ctx.ellipse(0, hy + 20, 17, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd24a";
  ctx.beginPath(); ctx.arc(0, hy + 26, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** A canvas with Mango on it (for a Phaser texture or the poster). */
export function catCanvas(w, h, s, opts) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  drawCat(c.getContext("2d"), w / 2, h / 2 + 4 * s, s, opts);
  return c;
}
