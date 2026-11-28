/* global Phaser */
// Drawing kit for the isometric town: the projection and small shape helpers shared by the
// town (isoTown.js) and the shop interiors (isoInteriors.js).
// Map x runs down-right on screen, map y runs down-left, z goes straight up.
// Depth sorting: everything that stands in the world uses the screen y of its front base point.

export const K = 0.75;
export const iso = (x, y, z = 0) => ({ x: (x - y) * K, y: ((x + y) * K) / 2 - z });
export const isoDepth = (x, y) => ((x + y) * K) / 2;

export const WALL = 14;      // must match shared/world.js
export const BACK_H = 112;   // height of the back walls (the front walls are cut away to show inside)
export const FRONT_H = 20;
const SEG = 16;              // long things are drawn in short pieces so depth sorting works along them
export const INK = 0x6b4a3a;

export const num = c => (typeof c === "number" ? c : parseInt(c.replace("#", ""), 16));
export function shade(c, amount) {
  const n = num(c);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255);
}
export const P = (x, y, z) => { const p = iso(x, y, z); return new Phaser.Geom.Point(p.x, p.y); };

export function poly(g, color, pts, alpha = 1) {
  g.fillStyle(num(color), alpha);
  g.fillPoints(pts, true);
}
/** A flat rectangle on the ground (or at height z). */
export function flat(g, x, y, w, h, color, z = 0, alpha = 1) {
  poly(g, color, [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)], alpha);
}

/**
 * A 3D box on its own Graphics, depth-sorted by its front corner.
 * Visible faces: top, south (y + h) and east (x + w).
 */
export function box(scene, { x, y, w, h, z = 0, height, color, south, east, top, depth, alpha = 1, edge = true }) {
  const g = scene.add.graphics().setDepth(depth ?? isoDepth(x + w, y + h));
  const z1 = z + height;
  poly(g, south ?? shade(color, -0.1), [P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z1), P(x, y + h, z1)], alpha);
  poly(g, east ?? shade(color, -0.2), [P(x + w, y, z), P(x + w, y + h, z), P(x + w, y + h, z1), P(x + w, y, z1)], alpha);
  poly(g, top ?? color, [P(x, y, z1), P(x + w, y, z1), P(x + w, y + h, z1), P(x, y + h, z1)], alpha);
  if (edge) {
    g.lineStyle(1.2, shade(color, -0.35), 0.5);
    g.strokePoints([P(x, y + h, z1), P(x + w, y + h, z1), P(x + w, y, z1)], false);
  }
  return g;
}

/** Split a long rectangle into short pieces along its long side. */
export function pieces(r) {
  const out = [];
  if (r.w >= r.h) for (let x = r.x; x < r.x + r.w; x += SEG) out.push({ ...r, x, w: Math.min(SEG, r.x + r.w - x) });
  else for (let y = r.y; y < r.y + r.h; y += SEG) out.push({ ...r, y, h: Math.min(SEG, r.y + r.h - y) });
  return out;
}

/** A long box, drawn as short pieces so depth sorting works along its length. */
export function longBox(scene, opts) {
  return pieces(opts).map(p => box(scene, { ...opts, ...p, edge: false }));
}

/** An upright cylinder (table leg, stool, pot, barrel) drawn into g. */
export function cylinder(g, x, y, r, z0, z1, side, top) {
  const a = iso(x, y, z0), b = iso(x, y, z1);
  const rx = r * K * Math.SQRT2, ry = rx / 2;
  g.fillStyle(num(side)).fillEllipse(a.x, a.y, rx * 2, ry * 2).fillRect(a.x - rx, b.y, rx * 2, a.y - b.y);
  g.fillStyle(num(top)).fillEllipse(b.x, b.y, rx * 2, ry * 2);
}

export function label(scene, x, y, z, text, bg, depth, size = 14) {
  const p = iso(x, y, z);
  return scene.add.text(p.x, p.y, text, {
    fontFamily: "Nunito, 'PingFang SC', system-ui, sans-serif", fontSize: `${size}px`, fontStyle: "bold",
    color: "#ffffff", backgroundColor: bg, padding: { x: 10, y: 4 },
  }).setOrigin(0.5, 1).setDepth(depth);
}
