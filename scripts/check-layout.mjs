// Checks that nothing in a district overlaps on screen: buildings, props (shopfronts, the torii, vending
// machines, trees…), signs and characters' name tags, projected the way public/js/isoKit.js draws them.
//   node scripts/check-layout.mjs [district] [--svg out.svg]      (default: littletokyo; --svg draws what it checked)
// (Name tags covering each other aren't checked: the game nudges them apart while you play, TownScene.declutterTags.)
// Things that belong together (a shop and the lanterns under its eaves, the shrine's gate and lanterns,
// a shop and the signs on its front) may touch. Solid things may also be partly hidden behind something
// in front of them (a row of shops on a street hides each other's side walls; trees behind the shops),
// EXCEPT the things you need to see or use: machines, the station stairs, the shrine and its gate, the
// bench and the bicycles. Signs and name tags must always be clear. Sign sizes are
// measured for every target language (the longest wins), so the check holds for all players.
import { PLACE_PROPS, PLACE_SIGNS, BUILDING_LIST, NPC_LIST, DISTRICTS, districtOfPlace, signLines } from "../shared/places.js";
import { doorOf } from "../shared/world.js";
import fs from "node:fs";

const args = process.argv.slice(2);
const svgAt = args.includes("--svg") ? args[args.indexOf("--svg") + 1] : null;
const district = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--svg") || "littletokyo";
const K = 0.75, BACK_H = 112, WALL = 14;
const iso = (x, y, z = 0) => ({ x: (x - y) * K, y: ((x + y) * K) / 2 - z });
const LANGS = ["en", "zh", "ja", "ko", "es"];
const SIGN_SIZE = { street: 11, board: 10, chalk: 10, sign: 11, neon: 13 };

// ---------------------------------------------------------------- geometry
const boxPts = (x, y, w, h, z0, z1) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].flatMap(([a, b]) => [iso(a, b, z0), iso(a, b, z1)]);
function hull(points) {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
const rect = (l, t, r, b) => [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];
/** Do two convex polygons overlap (by more than a pixel)? Separating axis test. */
function overlap(a, b) {
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const ax = -(q.y - p.y), ay = q.x - p.x, len = Math.hypot(ax, ay) || 1;
    const proj = s => s.map(v => (v.x * ax + v.y * ay) / len);
    const A = proj(a), B = proj(b);
    if (Math.max(...A) <= Math.min(...B) + 1 || Math.max(...B) <= Math.min(...A) + 1) return false;
  }
  return true;
}
// text width in px, roughly as Nunito / PingFang draw it (CJK, kana and Hangul are full-width)
const textW = (s, size) => [...s].reduce((w, ch) => w + (/[ᄀ-￯]/.test(ch) ? size * 1.02 : /\p{Emoji_Presentation}/u.test(ch) ? size * 1.2 : size * 0.56), 0);
function labelPoly(x, y, z, size, texts) {
  const p = iso(x, y, z);
  const lines = texts.flatMap(t => t.split("\n"));
  const w = Math.max(...lines.map(t => textW(t, size))) + 20, h = Math.max(...texts.map(t => t.split("\n").length)) * size * 1.3 + 8;
  return rect(p.x - w / 2, p.y - h, p.x + w / 2, p.y);
}

// ---------------------------------------------------------------- what's in the district
const inDistrict = place => districtOfPlace(place) === district;
const shapes = []; // { name, poly, foot: {x,y,w,h} | null, group }

for (const b of BUILDING_LIST.filter(b => inDistrict(b.id))) {
  const d = doorOf(b);
  const top = BACK_H + 10;
  const pts = [...boxPts(b.x, b.y, b.w, b.h, 0, 0), iso(b.x, b.y, top), iso(b.x + b.w, b.y, top), iso(b.x, b.y + b.h, top)];
  if (d.side === "south") pts.push(iso(d.x0 - 15, b.y + b.h + 24, 78), iso(d.x1 + 15, b.y + b.h + 24, 78));
  shapes.push({ name: `building ${b.id}`, poly: hull(pts), foot: { x: b.x, y: b.y, w: b.w, h: b.h + 24 }, group: b.id });
  shapes.push({ name: `${b.id} name on the back wall`, poly: labelPoly(b.x + b.w / 2, b.y + WALL, BACK_H + 34, 15, LANGS.map(l => `${b.sign} ${signLines({ text: b.name, bilingual: true }, l, b.id)}`)), foot: null, group: b.id, label: true });
}

const PROP = {
  shopfront: p => boxPts(p.x, p.y, p.w, p.h, 0, 70),
  ktownGate: p => boxPts(p.x - 18, p.y - 8, p.w + 36, p.h + 16, 0, 131),
  foodCart: p => boxPts(p.x - 6, p.y - 6, p.w + 12, p.h + 12, 0, 74),
  vending: p => boxPts(p.x, p.y, p.w, p.h, 0, 60),
  torii: p => (p.dir === "y" ? boxPts(p.x - 1, p.y - 22, p.h + 15, p.w + 44, 0, 118) : boxPts(p.x - 22, p.y - 1, p.w + 44, p.h + 15, 0, 118)),
  shrine: p => [...boxPts(p.x - 8, p.y - 8, p.w + 16, p.h + 16, 0, 64), ...boxPts(p.x + p.w / 2 - 12, p.y + p.h + 10, 24, 12, 0, 16)],
  stoneLantern: p => boxPts(p.x - 4, p.y - 4, p.w + 8, p.h + 8, 0, 49),
  backShop: p => boxPts(p.x, p.y - 16, p.w, p.h + 16, 0, 46),
  ticketMachine: p => boxPts(p.x, p.y, p.w, p.h, 0, 66),
  gachaRow: p => boxPts(p.x, p.y, p.w, p.h, 0, 52),
  nobori: p => boxPts(p.x, p.y, 16, 4, 0, 84),
  bicycle: p => boxPts(p.x, p.y, p.w, p.h, 0, 22),
  bench: p => boxPts(p.x, p.y, p.w, p.h, 0, 20),
  shoutengaiArch: p => boxPts(p.x - 4, p.y - 16, 16, p.h + 32, 0, 131),
  subwayEntrance: p => [...boxPts(p.x, p.y, p.w, p.h, 0, 34), ...boxPts(p.x - 26, p.y + p.h - 8, 24, 12, 0, 108)],
  lanterns: p => p.dir === "y" ? [iso(p.x, p.y, p.z ?? 92), iso(p.x, p.y + p.w, p.z ?? 92), iso(p.x, p.y, (p.z ?? 92) - 26), iso(p.x, p.y + p.w, (p.z ?? 92) - 26)]
    : [iso(p.x, p.y, p.z ?? 92), iso(p.x + p.w, p.y, p.z ?? 92), iso(p.x, p.y, (p.z ?? 92) - 26), iso(p.x + p.w, p.y, (p.z ?? 92) - 26)],
};
for (const p of PLACE_PROPS.filter(p => inDistrict(p.place))) {
  if (p.art === "sakura" || p.art === "ginkgo") { const q = iso(p.x, p.y); shapes.push({ name: `${p.art === "ginkgo" ? "ginkgo" : "cherry"} tree (${p.x}, ${p.y})`, poly: rect(q.x - 33, q.y - 86, q.x + 33, q.y + 6), foot: { x: p.x - 8, y: p.y - 8, w: 16, h: 16 }, group: null }); continue; }
  if (!PROP[p.art]) continue; // flat things (gravel, petals)
  // (`group` in the config: parts of one thing, like the shrine and its gate, may touch)
  shapes.push({ name: `${p.art} (${p.x}, ${p.y})`, poly: hull(PROP[p.art](p)), foot: { x: p.x, y: p.y, w: p.w, h: p.h }, group: p.group || null });
}

// Only things that really are one may touch: a prop's `group` in the config (the shrine and its gate), and
// lanterns with the shop they hang on (the nearest building or shopfront within 30 px).
const near = (a, b, m = 30) => a && b && a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h;
for (const s of shapes) if (!s.group) s.group = s.name;
for (const s of shapes.filter(s => s.name.startsWith("lanterns") && s.group === s.name)) {
  const shop = shapes.find(o => (o.name.startsWith("building") || o.name.startsWith("shopfront")) && near(o.foot, s.foot));
  if (shop) s.group = shop.group;
}

// signs: they belong to the thing they hang on (the nearest footprint within 40 px of the sign's spot)
const labels = [];
for (const s of PLACE_SIGNS.filter(s => inDistrict(s.place))) {
  const owner = shapes.find(x => near(x.foot, { x: s.x, y: s.y, w: 0, h: 0 }, 40));
  labels.push({ name: `sign "${s.text.en}"`, place: s.place, poly: labelPoly(s.x, s.y, s.z, SIGN_SIZE[s.kind] || 11, LANGS.map(l => signLines(s, l))), group: owner?.group || `sign ${s.text.en}` });
}
labels.push(...shapes.filter(s => s.label));
// name tags: name (14px) over the job / place line (11px), 66 px above the feet
const tags = NPC_LIST.filter(n => inDistrict(n.scene)).map(n => {
  const q = iso(n.x, n.y);
  const w = Math.max(...LANGS.map(l => Math.max(textW(n.person?.[l] || "", 14), textW(`${n.person?.[l] || ""} · ${n.name?.[l] || ""}`, 11)))) + 14;
  return { name: `name tag of ${n.person?.en || n.id}`, scene: n.scene, poly: rect(q.x - w / 2, q.y - 66 - 38, q.x + w / 2, q.y - 66) };
});

// ---------------------------------------------------------------- checks
const problems = [];
const solid = shapes.filter(s => !s.label);
// which of two overlapping things is in front (drawn later): the one whose footprint reaches further toward the viewer
const depthOf = s => (s.foot ? s.foot.x + s.foot.w + s.foot.y + s.foot.h : -Infinity);
const MUST_SEE = /^(ticketMachine|gachaRow|vending|subwayEntrance|torii|shrine|stoneLantern|bench|bicycle)\b/;
for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
  const a = solid[i], b = solid[j];
  if (a.group === b.group || !overlap(a.poly, b.poly)) continue;
  const behind = depthOf(a) < depthOf(b) ? a : b, front = behind === a ? b : a;
  if (MUST_SEE.test(behind.name)) problems.push(`${front.name} hides ${behind.name}`);
}
for (let i = 0; i < labels.length; i++) {
  for (let j = i + 1; j < labels.length; j++) if (overlap(labels[i].poly, labels[j].poly)) problems.push(`${labels[i].name} covers ${labels[j].name}`);
  for (const s of solid) if (s.group !== labels[i].group && overlap(labels[i].poly, s.poly)) problems.push(`${labels[i].name} covers ${s.name}`);
}
for (const t of tags) {
  // (over a sign of their own place is fine: the game fades a sign under a name tag, TownScene.fadeSignsUnder)
  for (const l of labels) if (l.place !== t.scene && overlap(t.poly, l.poly)) problems.push(`${t.name} covers ${l.name}`);
}
const area = DISTRICTS[district]?.area;
if (area) for (const s of solid) if (s.foot && !near(s.foot, area, 0)) problems.push(`${s.name} is outside the district`);

if (svgAt) {
  const all = [...solid, ...labels, ...tags].flatMap(s => s.poly);
  const minX = Math.min(...all.map(p => p.x)) - 10, minY = Math.min(...all.map(p => p.y)) - 10;
  const W = Math.max(...all.map(p => p.x)) - minX + 10, H = Math.max(...all.map(p => p.y)) - minY + 10;
  const pts = poly => poly.map(p => `${(p.x - minX).toFixed(1)},${(p.y - minY).toFixed(1)}`).join(" ");
  const esc = t => t.replace(/[<&>"]/g, c => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;", "\"": "&quot;" })[c]);
  const draw = (list, fill, stroke) => list.map(s => `<polygon points="${pts(s.poly)}" fill="${fill}" stroke="${stroke}" stroke-width="1"><title>${esc(s.name)}</title></polygon><text x="${(s.poly[0].x - minX + 2).toFixed(1)}" y="${(Math.max(...s.poly.map(p => p.y)) - minY - 3).toFixed(1)}" font-size="8" fill="#333">${esc(s.name.slice(0, 40))}</text>`).join("");
  fs.writeFileSync(svgAt, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ${W} ${H}" style="background:#eef6e8">${draw(solid, "rgba(120,140,200,.35)", "#4a5a9a")}${draw(labels, "rgba(240,120,120,.35)", "#b03030")}${draw(tags, "rgba(80,190,120,.35)", "#2a7a4a")}</svg>`);
}
console.log(`${district}: ${solid.length} things, ${labels.length} signs, ${tags.length} name tags`);
console.log(problems.length ? problems.map(p => `✗ ${p}`).join("\n") : "✓ nothing overlaps");
process.exitCode = problems.length ? 1 : 0;
