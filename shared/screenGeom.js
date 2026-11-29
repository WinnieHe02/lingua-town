// Where things land on screen in the isometric view, for keeping them from overlapping: used when the town
// places its trees (shared/townTrees.js) and by the layout checker (scripts/check-layout.mjs). The same
// projection as public/js/isoKit.js: screen x = (x - y)·0.75, screen y = (x + y)·0.375 − z.
export const K = 0.75, BACK_H = 112, WALL = 14;
export const iso = (x, y, z = 0) => ({ x: (x - y) * K, y: ((x + y) * K) / 2 - z });

/** The 8 corners of a box (footprint x, y, w, h; from height z0 to z1). */
export const boxPts = (x, y, w, h, z0, z1) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].flatMap(([a, b]) => [iso(a, b, z0), iso(a, b, z1)]);

/** The convex hull of some screen points. */
export function hull(points) {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
export const rect = (l, t, r, b) => [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];

/** Do two convex polygons overlap (by more than a pixel)? Separating axis test. */
export function overlap(a, b) {
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const ax = -(q.y - p.y), ay = q.x - p.x, len = Math.hypot(ax, ay) || 1;
    const proj = s => s.map(v => (v.x * ax + v.y * ay) / len);
    const A = proj(a), B = proj(b);
    if (Math.max(...A) <= Math.min(...B) + 1 || Math.max(...B) <= Math.min(...A) + 1) return false;
  }
  return true;
}

/** A building with its tall back walls and the awning over a south door (shared/world.js → BUILDINGS). */
export function buildingPoly(b, doorOf) {
  const d = doorOf(b), top = BACK_H + 10;
  const pts = [...boxPts(b.x, b.y, b.w, b.h, 0, 0), iso(b.x, b.y, top), iso(b.x + b.w, b.y, top), iso(b.x, b.y + b.h, top)];
  if (d.side === "south") pts.push(iso(d.x0 - 15, b.y + b.h + 24, 78), iso(d.x1 + 15, b.y + b.h + 24, 78));
  else pts.push(iso(b.x + b.w + 24, d.y0 - 15, 78), iso(b.x + b.w + 24, d.y1 + 15, 78));
  return hull(pts);
}
/** A decorative house with its gabled roof (shared/world.js → HOUSES). */
export const housePoly = h => hull(boxPts(h.x, h.y, h.w, h.h, 0, 104));
/** A tree's canopy (the "tree" / "blossom" / "autumn" textures). */
export const treePoly = (x, y) => { const q = iso(x, y); return rect(q.x - 33, q.y - 86, q.x + 33, q.y + 6); };
/** The billboard by the crossroads: posts and a 150 × 96 picture 58 px up. */
export const billboardPoly = p => { const q = iso(p.x + p.w / 2, p.y, 58); return rect(q.x - 75, q.y - 96, q.x + 75, iso(p.x + p.w / 2, p.y).y + 4); };

// text width in px, roughly as Nunito / PingFang draw it (CJK, kana and Hangul are full-width)
export const textW = (s, size) => [...s].reduce((w, ch) => w + (/[ᄀ-￯]/.test(ch) ? size * 1.02 : /\p{Emoji_Presentation}/u.test(ch) ? size * 1.2 : size * 0.56), 0);
export const SIGN_SIZE = { street: 11, board: 10, chalk: 10, sign: 11, neon: 13 };
/** A sign's label (every language's text: the widest wins), drawn at (x, y, z) above its spot. */
export function labelPoly(x, y, z, size, texts) {
  const p = iso(x, y, z);
  const lines = texts.flatMap(t => t.split("\n"));
  const w = Math.max(...lines.map(t => textW(t, size))) + 20, h = Math.max(...texts.map(t => t.split("\n").length)) * size * 1.3 + 8;
  return rect(p.x - w / 2, p.y - h, p.x + w / 2, p.y);
}
