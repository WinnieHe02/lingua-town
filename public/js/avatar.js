// Chibi avatars drawn with the Canvas 2D API: big head, small body, soft outlines.
// One renderer for everything: town sprites (Phaser canvas textures), the closet preview and
// the closet's item icons. All drawing happens in a 100 x 140 unit box; the feet are at y ~ 132.
import { itemById, SKINS, HAIR_COLORS, DEFAULT_WEAR, SLOTS } from "/shared/items.js";
import { drawThing } from "./itemArt.js";

export const AV_W = 100;
export const AV_H = 140;
const INK = "#5b4038";
const BLUSH = "rgba(255, 128, 150, 0.42)";

/**
 * Everything needed to draw someone: { skin, hair, hairColor (hex), parts: { slot: { id, hex } }, apron }.
 * look = { skin, hair, hairColor } ids; outfit = { slot: { itemId, color } }.
 */
export function avatarSpec(look = {}, outfit = {}, held = null) {
  const parts = {};
  for (const slot of SLOTS) {
    // (a piece that doesn't exist in that colour falls back to the basics, so nobody is ever drawn without a top or bottom)
    for (const e of [outfit?.[slot], DEFAULT_WEAR[slot]]) {
      const item = e && itemById(e.itemId);
      const colour = item?.colors[e.color];
      if (item && colour && item.slot === slot) { parts[slot] = { id: item.id, hex: colour.hex, colorId: e.color }; break; }
    }
  }
  return {
    skin: SKINS[look.skin] || SKINS.light,
    hair: look.hair || "short",
    hairColor: HAIR_COLORS[look.hairColor] || look.hairColor || HAIR_COLORS.brown,
    parts,
    held,
  };
}

/** A stable cache key for a spec (used for Phaser textures). */
export const specKey = (spec, step = 0) =>
  `av:${spec.skin}:${spec.hair}:${spec.hairColor}:${spec.apron || ""}:` +
  SLOTS.map(s => (spec.parts[s] ? `${spec.parts[s].id}.${spec.parts[s].hex}` : "")).join("|") + `:${spec.held || ""}:${step}`;

// ---------------------------------------------------------------- tiny drawing helpers
function setup(ctx) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
}
function shape(ctx, fill, path, lw = 2.2) {
  ctx.beginPath();
  path();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
}
const ellipse = (ctx, x, y, rx, ry) => ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
function rrect(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/** A rounded "tube" (arm / leg) with an outline: draw an ink stroke, then the colour on top. */
function tube(ctx, x1, y1, x2, y2, width, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = INK; ctx.lineWidth = width + 4.4; ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = width; ctx.stroke();
}
// Slightly darker / lighter versions of a colour, for shading and details.
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}
const isLight = hex => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 200;
};

// ---------------------------------------------------------------- body parts
const LEGS = { left: 43, right: 57 };

function drawLegs(ctx, spec, lift) {
  const bottom = spec.parts.bottom?.id;
  if (bottom === "trousers") return; // covered
  for (const side of ["left", "right"]) tube(ctx, LEGS[side], 104, LEGS[side], 121 - lift[side], 7.5, spec.skin);
}

function drawShoes(ctx, spec, lift) {
  const shoes = spec.parts.shoes;
  if (!shoes) return;
  for (const side of ["left", "right"]) {
    const x = LEGS[side], y = 122 - lift[side];
    const dir = side === "left" ? -1 : 1;
    if (shoes.id === "rainboots") {
      shape(ctx, shoes.hex, () => {
        rrect(ctx, x - 6.5, y - 15, 13, 18, 4);
      });
      shape(ctx, shoes.hex, () => rrect(ctx, x - 7 + dir * 1.5, y - 1, 15, 8, 4));
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath(); rrect(ctx, x - 4, y - 12, 2.5, 9, 1.2); ctx.fill();
    } else {
      shape(ctx, shoes.hex, () => rrect(ctx, x - 7.5 + dir * 1.5, y - 3, 15, 9.5, 4.5));
      ctx.fillStyle = isLight(shoes.hex) ? "#d9d2c8" : "#ffffff";
      ctx.beginPath(); rrect(ctx, x - 6.4 + dir * 1.5, y + 3.2, 12.8, 2.2, 1.1); ctx.fill();
    }
  }
}

function drawBottom(ctx, spec, lift) {
  const b = spec.parts.bottom;
  if (!b) return;
  if (b.id === "trousers") {
    for (const side of ["left", "right"]) tube(ctx, LEGS[side], 100, LEGS[side], 119 - lift[side], 11, b.hex);
    shape(ctx, b.hex, () => rrect(ctx, 35, 93, 30, 12, 4));
    ctx.fillStyle = b.hex; ctx.fillRect(37.5, 101, 25, 6); // join the legs to the waist without a seam
  } else if (b.id === "skirt") {
    shape(ctx, b.hex, () => {
      ctx.moveTo(37, 93); ctx.lineTo(63, 93); ctx.lineTo(69, 112);
      ctx.quadraticCurveTo(50, 117, 31, 112); ctx.closePath();
    });
    ctx.strokeStyle = shade(b.hex, -0.18); ctx.lineWidth = 1.4;
    for (const x of [43, 50, 57]) { ctx.beginPath(); ctx.moveTo(x, 98); ctx.lineTo(x + (x - 50) * 0.35, 112); ctx.stroke(); }
  } else { // shorts
    shape(ctx, b.hex, () => {
      ctx.moveTo(36, 93); ctx.lineTo(64, 93); ctx.lineTo(65.5, 110); ctx.lineTo(52, 110);
      ctx.lineTo(50, 103); ctx.lineTo(48, 110); ctx.lineTo(34.5, 110); ctx.closePath();
    });
  }
}

function torsoPath(ctx) {
  ctx.moveTo(38, 70); ctx.lineTo(62, 70);
  ctx.quadraticCurveTo(68, 72, 68, 84); ctx.lineTo(67, 101); ctx.lineTo(33, 101);
  ctx.lineTo(32, 84); ctx.quadraticCurveTo(32, 72, 38, 70);
}

function drawArms(ctx, spec, swing, icon) {
  const top = spec.parts.top;
  const longSleeve = top?.id === "hoodie" || top?.id === "varsity";
  const sleeve = top?.id === "varsity" ? "#f3ead7" : top?.hex; // the varsity jacket has cream sleeves
  for (const [dir, s] of [[-1, swing], [1, -swing]]) {
    const sx = 50 + dir * 16, sy = 77;
    const hx = 50 + dir * 23 + s * 0.5, hy = 95 - Math.abs(s) * 0.3;
    if (!icon && !longSleeve) tube(ctx, sx, sy, hx, hy, 7.5, spec.skin);
    if (top) {
      const k = longSleeve ? 0.92 : 0.42;
      tube(ctx, sx, sy, sx + (hx - sx) * k, sy + (hy - sy) * k, longSleeve ? 10 : 11, sleeve);
    }
    if (!icon) shape(ctx, spec.skin, () => ellipse(ctx, hx, hy + 1.5, 4.6, 4.6), 2);
  }
}

function drawTop(ctx, spec) {
  const top = spec.parts.top;
  if (!top) return;
  shape(ctx, top.hex, () => torsoPath(ctx));
  if (top.id === "tshirt") { // stripes, clipped to the shirt
    ctx.save();
    ctx.beginPath(); torsoPath(ctx); ctx.clip();
    ctx.fillStyle = top.colorId === "white" ? "#8fb3e8" : "rgba(255,255,255,0.85)";
    for (const y of [77, 85, 93]) ctx.fillRect(30, y, 40, 3.4);
    ctx.restore();
    ctx.beginPath(); torsoPath(ctx); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (top.id === "varsity") { // cream trim, snap buttons and a big letter R
    ctx.save();
    ctx.beginPath(); torsoPath(ctx); ctx.clip();
    ctx.fillStyle = "#f3ead7"; ctx.fillRect(30, 97, 40, 5);
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(49.2, 70, 1.6, 31);
    ctx.restore();
    ctx.fillStyle = "#f3ead7";
    for (const y of [77, 84, 91]) { ctx.beginPath(); ctx.arc(52.5, y, 1.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 2.4; ctx.strokeStyle = "#f3ead7"; ctx.strokeText("R", 42, 82);
    ctx.fillStyle = top.hex; ctx.fillText("R", 42, 82);
    ctx.strokeStyle = "#f3ead7"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(50, 70, 6.5, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke();
  } else if (top.id === "hoodie") {
    shape(ctx, shade(top.hex, -0.06), () => rrect(ctx, 40, 88, 20, 10, 4), 1.6); // pocket
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6;
    for (const x of [46, 54]) { ctx.beginPath(); ctx.moveTo(x, 74); ctx.lineTo(x, 82); ctx.stroke(); }
  } else { // collar
    ctx.strokeStyle = shade(top.hex, -0.25); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(50, 70, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  if (spec.apron) {
    shape(ctx, spec.apron, () => rrect(ctx, 40, 79, 20, 24, 3), 1.8);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(41, 79); ctx.lineTo(39, 71); ctx.moveTo(59, 79); ctx.lineTo(61, 71); ctx.stroke();
  }
}

function drawHood(ctx, spec) {
  if (spec.parts.top?.id !== "hoodie") return;
  shape(ctx, shade(spec.parts.top.hex, -0.05), () => ellipse(ctx, 50, 72, 19, 7));
}

function drawScarf(ctx, spec) {
  const n = spec.parts.neck;
  if (!n) return;
  shape(ctx, n.hex, () => rrect(ctx, 56, 72, 8.5, 19, 3.5), 2);
  shape(ctx, n.hex, () => rrect(ctx, 34, 68, 32, 10, 5));
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1.3;
  for (const y of [85, 88]) { ctx.beginPath(); ctx.moveTo(57.5, y); ctx.lineTo(62.5, y); ctx.stroke(); }
}

// ---------------------------------------------------------------- head, face, hair
const HEAD = { x: 50, y: 44, rx: 31, ry: 29 };

function fringe(ctx) { // jagged bangs, drawn right to left
  ctx.lineTo(79, 44);
  ctx.quadraticCurveTo(75, 35, 70, 42); ctx.lineTo(64, 31);
  ctx.quadraticCurveTo(58, 37, 54, 41); ctx.lineTo(48, 29);
  ctx.quadraticCurveTo(42, 36, 37, 41); ctx.lineTo(32, 31);
  ctx.quadraticCurveTo(25, 37, 21, 46);
}

function drawBackHair(ctx, spec) {
  const c = spec.hairColor;
  if (spec.hair === "long") {
    shape(ctx, shade(c, -0.05), () => {
      ctx.moveTo(19, 40); ctx.lineTo(14, 92); ctx.quadraticCurveTo(50, 102, 86, 92); ctx.lineTo(81, 40); ctx.closePath();
    });
  } else if (spec.hair === "twintails") {
    for (const dir of [-1, 1]) {
      shape(ctx, c, () => ellipse(ctx, 50 + dir * 37, 62, 8.5, 17));
      shape(ctx, "#f28da8", () => ellipse(ctx, 50 + dir * 33, 44, 4, 4), 1.6); // hair tie
    }
  } else if (spec.hair === "bun") {
    shape(ctx, c, () => ellipse(ctx, 50, 2, 12.5, 11));
    ctx.strokeStyle = shade(c, -0.18); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(50, 2, 6.5, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  }
}

function drawFrontHair(ctx, spec) {
  const c = spec.hairColor;
  const h = spec.hair;
  if (h === "bob" || h === "long") {
    shape(ctx, c, () => {
      ctx.moveTo(16, 70); ctx.bezierCurveTo(4, -12, 96, -12, 84, 70);
      ctx.lineTo(78, 70); ctx.lineTo(78, 47);
      fringe(ctx);
      ctx.lineTo(22, 70); ctx.closePath();
    });
  } else if (h === "spiky") {
    shape(ctx, c, () => {
      ctx.moveTo(18, 54); ctx.lineTo(13, 31); ctx.lineTo(21, 26); ctx.lineTo(18, 12); ctx.lineTo(33, 15);
      ctx.lineTo(39, 1); ctx.lineTo(50, 11); ctx.lineTo(62, 1); ctx.lineTo(67, 15); ctx.lineTo(82, 12);
      ctx.lineTo(79, 26); ctx.lineTo(87, 31); ctx.lineTo(82, 54);
      fringe(ctx);
      ctx.closePath();
    });
  } else { // short, bun, twintails
    shape(ctx, c, () => {
      ctx.moveTo(18, 56); ctx.bezierCurveTo(10, -9, 90, -9, 82, 56);
      fringe(ctx);
      ctx.closePath();
    });
  }
  // a soft shine
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(50, 34, 22, 1.2 * Math.PI, 1.45 * Math.PI); ctx.stroke();
}

function drawHead(ctx, spec) {
  for (const dir of [-1, 1]) shape(ctx, spec.skin, () => ellipse(ctx, 50 + dir * 30, 50, 5.5, 6.5), 2);
  shape(ctx, spec.skin, () => ellipse(ctx, HEAD.x, HEAD.y, HEAD.rx, HEAD.ry));
}

/**
 * Faces: "normal", "blink", "talk" (mouth open), "happy" (^ ^ eyes, big smile),
 * "puzzled" (wobbly mouth and a sweat drop).
 */
function drawFace(ctx, face = "normal") {
  const eyesClosed = face === "blink" || face === "happy";
  for (const x of [39, 61]) {
    if (eyesClosed) {
      ctx.strokeStyle = "#2b1d19"; ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (face === "happy") ctx.arc(x, 53, 4, 1.15 * Math.PI, 1.85 * Math.PI); // ^ shape
      else ctx.arc(x, 49, 4, 0.2 * Math.PI, 0.8 * Math.PI);                    // closed lids
      ctx.stroke();
      continue;
    }
    const small = face === "puzzled" && x === 61;
    ctx.fillStyle = "#2b1d19"; ctx.beginPath(); ellipse(ctx, x, 51, small ? 2.8 : 3.5, small ? 3.6 : 4.7); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ellipse(ctx, x + 1.1, 49.2, 1.5, 1.5); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ellipse(ctx, x - 1, 53.3, 0.9, 0.9); ctx.fill();
  }
  ctx.fillStyle = face === "happy" ? "rgba(255, 110, 140, 0.55)" : BLUSH;
  for (const x of [31.5, 68.5]) { ctx.beginPath(); ellipse(ctx, x, 59, 5.2, 3.2); ctx.fill(); }

  ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
  if (face === "talk") {
    ctx.fillStyle = "#b5545c"; ctx.beginPath(); ellipse(ctx, 50, 59, 2.6, 2.4); ctx.fill(); ctx.stroke();
  } else if (face === "happy") {
    ctx.fillStyle = "#b5545c";
    ctx.beginPath(); ctx.moveTo(45.5, 57); ctx.quadraticCurveTo(50, 64.5, 54.5, 57); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (face === "puzzled") {
    ctx.beginPath(); ctx.moveTo(46, 59); ctx.quadraticCurveTo(48, 57, 50, 59); ctx.quadraticCurveTo(52, 61, 54, 59); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(50, 57.5, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
}

function drawGlasses(ctx, spec) {
  const g = spec.parts.face;
  if (!g) return;
  ctx.globalAlpha = 0.9;
  for (const x of [39, 61]) shape(ctx, g.hex, () => ellipse(ctx, x, 51, 7.5, 7), 2.2);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(46.5, 50); ctx.quadraticCurveTo(50, 47.5, 53.5, 50); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (const x of [36, 58]) { ctx.beginPath(); ellipse(ctx, x, 48, 1.8, 1.4); ctx.fill(); }
}

function drawHat(ctx, spec) {
  const hat = spec.parts.hat;
  if (!hat) return;
  if (hat.id === "cap") {
    shape(ctx, hat.hex, () => rrect(ctx, 56, 26, 33, 9, 4.5)); // brim (faces right; sprites flip)
    shape(ctx, hat.hex, () => {
      ctx.moveTo(18, 33); ctx.bezierCurveTo(16, -4, 84, -4, 82, 33); ctx.closePath();
    });
    ctx.strokeStyle = shade(hat.hex, -0.2); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(50, 6.5); ctx.lineTo(50, 32); ctx.stroke();
    shape(ctx, shade(hat.hex, -0.1), () => ellipse(ctx, 50, 6, 3, 2.4), 1.6);
  } else if (hat.id === "sunhat") {
    const straw = "#e8cf8f";
    shape(ctx, straw, () => ellipse(ctx, 50, 28, 45, 9.5));
    shape(ctx, straw, () => {
      ctx.moveTo(29, 28); ctx.bezierCurveTo(27, 0, 73, 0, 71, 28); ctx.closePath();
    });
    ctx.fillStyle = hat.colorId === "natural" ? "#b07a4a" : hat.hex;
    ctx.beginPath(); rrect(ctx, 29.5, 20.5, 41, 6, 2); ctx.fill();
    ctx.strokeStyle = "rgba(160,120,60,0.45)"; ctx.lineWidth = 1;
    for (const x of [36, 44, 56, 64]) { ctx.beginPath(); ctx.moveTo(x, 9); ctx.lineTo(x + (x - 50) * 0.08, 19); ctx.stroke(); }
  } else if (hat.id === "bandana") { // NPC-only: a ramen chef's twisted headband (hachimaki)
    shape(ctx, hat.hex, () => rrect(ctx, 19, 17, 62, 9, 4.5));
    ctx.strokeStyle = shade(hat.hex, -0.25); ctx.lineWidth = 1.2;
    for (const x of [28, 40, 52, 64, 74]) { ctx.beginPath(); ctx.moveTo(x, 17.5); ctx.lineTo(x + 5, 25.5); ctx.stroke(); }
    shape(ctx, hat.hex, () => ellipse(ctx, 22, 21, 5, 4), 1.5);
  } else if (hat.id === "chef" || hat.id === "beret") { // NPC-only hats
    if (hat.id === "chef") {
      shape(ctx, hat.hex, () => rrect(ctx, 30, 14, 40, 14, 4));
      shape(ctx, hat.hex, () => { ellipse(ctx, 38, 9, 10, 9); }); shape(ctx, hat.hex, () => { ellipse(ctx, 62, 9, 10, 9); });
      shape(ctx, hat.hex, () => { ellipse(ctx, 50, 5, 11, 9); });
    } else {
      shape(ctx, hat.hex, () => { ctx.moveTo(18, 26); ctx.bezierCurveTo(14, 2, 86, 2, 82, 22); ctx.quadraticCurveTo(50, 30, 18, 26); });
      shape(ctx, hat.hex, () => ellipse(ctx, 52, 5, 2.4, 2.4), 1.5);
    }
  }
}

// ---------------------------------------------------------------- public drawing API
/**
 * Draw a whole avatar into ctx (in avatar units: set ctx.scale first).
 * step: 0 standing, 1 / 2 walking frames.
 */
export function drawAvatar(ctx, spec, { step = 0, face = "normal" } = {}) {
  setup(ctx);
  const lift = { left: step === 1 ? 3.5 : 0, right: step === 2 ? 3.5 : 0 };
  const swing = step === 1 ? 3 : step === 2 ? -3 : 0;

  ctx.fillStyle = "rgba(60, 40, 30, 0.16)";
  ctx.beginPath(); ellipse(ctx, 50, 131, 24, 5.5); ctx.fill();

  drawBackHair(ctx, spec);
  drawLegs(ctx, spec, lift);
  drawShoes(ctx, spec, lift);
  drawBottom(ctx, spec, lift);
  drawArms(ctx, spec, swing, false);
  drawTop(ctx, spec);
  if (spec.held) drawThing(ctx, spec.held, 36, 58 - swing * 0.5, 68); // in the right hand, in front of the body
  drawHood(ctx, spec);
  drawScarf(ctx, spec);
  drawHead(ctx, spec);
  drawFace(ctx, face);
  drawFrontHair(ctx, spec);
  drawGlasses(ctx, spec);
  drawHat(ctx, spec);
  if (face === "puzzled") { // a sweat drop, on top of the hair
    ctx.fillStyle = "#a9dcf6"; ctx.strokeStyle = "#5f9fc8"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(84, 30); ctx.quadraticCurveTo(90, 40, 84, 42); ctx.quadraticCurveTo(78, 40, 84, 30); ctx.fill(); ctx.stroke();
  }
}

// Where each kind of thing sits in the avatar box, for icons: [x0, y0, x1, y1].
const ICON_BOX = {
  hat: [6, -4, 94, 40], face: [27, 40, 73, 62], neck: [30, 62, 70, 96],
  top: [22, 64, 78, 104], bottom: [28, 88, 72, 122], shoes: [30, 104, 70, 132], hair: [2, -6, 98, 100],
};

/** Fit a region of the avatar box into a size x size canvas area. */
function fit(ctx, box, size, pad) {
  const [x0, y0, x1, y1] = box;
  const s = (size - pad * 2) / Math.max(x1 - x0, y1 - y0);
  ctx.translate(size / 2 - ((x0 + x1) / 2) * s, size / 2 - ((y0 + y1) / 2) * s);
  ctx.scale(s, s);
}

/** Icon of one clothing item (in a given colour) for the closet grid. */
export function drawItemIcon(ctx, itemId, colorId, size, pad = 10) {
  const item = itemById(itemId);
  if (!item) return;
  const spec = { skin: SKINS.light, hair: "short", hairColor: HAIR_COLORS.brown, parts: {} };
  spec.parts[item.slot] = { id: item.id, hex: item.colors[colorId].hex, colorId };
  ctx.save();
  setup(ctx);
  fit(ctx, ICON_BOX[item.slot], size, pad);
  const still = { left: 0, right: 0 };
  switch (item.slot) {
    case "hat": drawHat(ctx, spec); break;
    case "face": drawGlasses(ctx, spec); break;
    case "neck": drawScarf(ctx, spec); break;
    case "top": drawArms(ctx, spec, 0, true); drawTop(ctx, spec); drawHood(ctx, spec); break;
    case "bottom": drawBottom(ctx, spec, still); break;
    case "shoes": drawShoes(ctx, spec, still); break;
  }
  ctx.restore();
}

/** Icon of a head with a hairstyle, for the hair tab. */
export function drawHairIcon(ctx, look, size, pad = 6) {
  const spec = avatarSpec(look, {});
  ctx.save();
  setup(ctx);
  fit(ctx, [6, -6, 94, 82], size, pad);
  drawBackHair(ctx, spec);
  drawHead(ctx, spec);
  drawFace(ctx);
  drawFrontHair(ctx, spec);
  ctx.restore();
}
