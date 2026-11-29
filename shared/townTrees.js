// The main town's trees: the park corners, the residential gardens, rows by the drive-through, the north
// border and the south side of Maple Lane, plus a ring outside the map. A fixed list (a seeded random
// number, the same in every browser), and any tree whose canopy would overlap a building, a house, a prop
// (the billboard) or a sign on screen is left out, so no tree ever stands in a wall.
// Drawn by public/js/isoTown.js; checked by scripts/check-layout.mjs main.
import { WORLD, PARK, STATION_ROAD, MAPLE_LANE, BUILDINGS, HOUSES, doorOf } from "./world.js";
import { DRIVE_THRU, PLACE_PROPS, districtOfPlace, signLines } from "./places.js";
import { TOWN_TEXT } from "./townText.js";
import { overlap, buildingPoly, housePoly, treePoly, billboardPoly, labelPoly, SIGN_SIZE } from "./screenGeom.js";

// mulberry32: a tiny seeded random number generator
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function candidates() {
  const r = seeded(20261128);
  const between = (lo, hi) => Math.round(lo + r() * (hi - lo));
  const kind = p => (r() < p ? "blossom" : "tree");
  const out = [];
  for (const [x, y] of [[PARK.x + 150, PARK.y + 180], [PARK.x + PARK.w - 130, PARK.y + 190], [PARK.x + 160, PARK.y + PARK.h - 170], [PARK.x + PARK.w - 140, PARK.y + PARK.h - 160]]) out.push({ x, y, kind: kind(0.3), solid: true });
  for (const [x, y] of [[250, 860], [470, 860], [230, 1060], [600, 1250], [40, 1060]]) out.push({ x, y, kind: kind(0.3), solid: true });
  const lot = DRIVE_THRU?.drive.lot;
  for (let x = 1320; x < WORLD.width; x += 110) for (const y of [1370, 1480]) if (!lot || x < lot.x - 30 || x > lot.x + lot.w + 20) out.push({ x: x + between(-20, 20), y: y + between(-20, 20), kind: kind(0.3), solid: true });
  for (const [x, y] of [[-120, 300], [-160, 900], [-110, 1400], [WORLD.width + 140, 900], [WORLD.width + 120, 1300], [400, WORLD.height + 90], [900, WORLD.height + 120], [1600, WORLD.height + 100], [2200, WORLD.height + 120]]) out.push({ x, y, kind: kind(0.3) });
  for (let x = 40; x < WORLD.width; x += 120) if (Math.abs(x - (STATION_ROAD.x + 50)) > 110) out.push({ x: x + between(-20, 20), y: 30 + between(0, 30), kind: kind(0.25) });
  for (let x = 40; x < STATION_ROAD.x - 60; x += 110) out.push({ x, y: MAPLE_LANE.y + MAPLE_LANE.h + 30 + between(0, 20), kind: kind(0.3) });
  return out;
}

// what a tree must never overlap on screen: buildings, houses, the billboard and every sign (in every language)
const inMain = id => districtOfPlace(id) === "main";
const blockers = () => [
  ...BUILDINGS.filter(b => inMain(b.id)).map(b => buildingPoly(b, doorOf)),
  ...HOUSES.map(housePoly),
  ...PLACE_PROPS.filter(p => inMain(p.place) && p.art === "billboard").map(billboardPoly),
  ...TOWN_TEXT.filter(t => !t.place || inMain(t.place)).map(t => labelPoly(t.x, t.y, t.z, SIGN_SIZE[t.kind] || 11, LANGS.map(l => signLines(t, l)))),
];
const LANGS = ["en", "zh", "ja", "ko", "es"];

let cached = null;
/** The trees, minus any whose canopy would overlap a building, house, the billboard or a sign. */
export function townTrees() {
  if (cached) return cached;
  const avoid = blockers();
  return (cached = candidates().filter(t => !avoid.some(p => overlap(treePoly(t.x, t.y), p))));
}
