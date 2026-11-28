// Checks that everything in a district can be walked to: from where you arrive (Little Tokyo: the station
// exit; K-Town: the gateway) to every door, every character (within talking range) and every machine,
// with the same walls, counters and solid props the game uses (shared/world.js, places/*.js → props
// with `solid`), plus room for the player's body.
//   node scripts/check-paths.mjs [district]      (default: littletokyo)
import { buildColliders, BUILDINGS, doorOf, TALK_RANGE } from "../shared/world.js";
import { PLACE_PROPS, NPC_LIST, DISTRICTS, districtOfPlace } from "../shared/places.js";
import { STATIONS } from "../shared/subway.js";
import { MACHINE_AT } from "../shared/ramen.js";
import { GACHA_AT } from "../shared/gacha.js";

const district = process.argv[2] || "littletokyo";
const A = DISTRICTS[district].area;
const BODY = 10, STEP = 6;
const start = district === "littletokyo" ? STATIONS.littletokyo.exit : { x: DISTRICTS[district].gate?.x ?? A.x + A.w / 2, y: A.y + A.h - 20 };

const solids = [
  ...buildColliders(),
  ...PLACE_PROPS.filter(p => p.solid && districtOfPlace(p.place) === district).map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
];
const blocked = (x, y) => x < A.x || x > A.x + A.w || y < A.y || y > A.y + A.h
  || solids.some(r => x > r.x - BODY && x < r.x + r.w + BODY && y > r.y - BODY && y < r.y + r.h + BODY);

// flood fill from the arrival point
const key = (i, j) => `${i},${j}`;
const cell = (x, y) => [Math.round((x - A.x) / STEP), Math.round((y - A.y) / STEP)];
const seen = new Set();
const [si, sj] = cell(start.x, start.y);
const queue = [[si, sj]];
seen.add(key(si, sj));
while (queue.length) {
  const [i, j] = queue.pop();
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ni = i + di, nj = j + dj, k = key(ni, nj);
    if (seen.has(k) || blocked(A.x + ni * STEP, A.y + nj * STEP)) continue;
    seen.add(k);
    queue.push([ni, nj]);
  }
}
/** Can you stand within `range` of (x, y)? */
const reachable = (x, y, range) => {
  for (let dx = -range; dx <= range; dx += STEP) for (let dy = -range; dy <= range; dy += STEP) {
    if (Math.hypot(dx, dy) > range) continue;
    const [i, j] = cell(x + dx, y + dy);
    if (seen.has(key(i, j))) return true;
  }
  return false;
};

const targets = [];
for (const b of BUILDINGS.filter(b => districtOfPlace(b.id) === district)) {
  const d = doorOf(b);
  targets.push([`${b.id}: outside the door`, d.outside.x, d.outside.y, 16]);
  targets.push([`${b.id}: inside`, d.side === "south" ? (d.x0 + d.x1) / 2 : b.x + b.w - 40, d.side === "south" ? b.y + b.h - 40 : (d.y0 + d.y1) / 2, 16]);
}
for (const n of NPC_LIST.filter(n => districtOfPlace(n.scene) === district && !n.stations)) targets.push([`talk to ${n.person?.en || n.id}`, n.x, n.y, TALK_RANGE]);
if (district === "littletokyo") {
  targets.push(["ramen ticket machine", MACHINE_AT.x, MACHINE_AT.y, 60], ["gacha machines", GACHA_AT.x, GACHA_AT.y, 60]);
  targets.push(["subway entrance (the way back)", STATIONS.littletokyo.entrance.x, STATIONS.littletokyo.entrance.y, 40]);
}
for (const p of PLACE_PROPS.filter(p => districtOfPlace(p.place) === district && ["shopfront", "vending", "shrine", "torii"].includes(p.art))) {
  targets.push([`${p.art} (${p.x}, ${p.y}): its front`, p.x + p.w / 2, p.y + p.h + 14, 24]);
}
const bad = targets.filter(([, x, y, r]) => !reachable(x, y, r));
console.log(`${district}: walked ${seen.size} cells from (${start.x}, ${start.y}); ${targets.length} places checked`);
console.log(bad.length ? bad.map(([n]) => `✗ can't reach ${n}`).join("\n") : "✓ everything can be walked to");
process.exitCode = bad.length ? 1 : 0;
