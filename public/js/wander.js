// Where the town's characters walk. Positions are a pure function of time, so every player sees
// them in (nearly) the same place without any extra network traffic: each route loops forever,
// pausing at each point for `wait` ms and walking between points at a steady pace.
import { ITEMS, defaultLook } from "/shared/items.js";
import { CHARACTERS } from "/shared/places.js";
import {
  BUILDINGS, SIDEWALK_TOP, SIDEWALK_BOTTOM, STATION_WALKS, MAPLE_WALK, PLAZA, PARK, FOUNTAIN, WORLD,
} from "/shared/world.js";

/** points: [{ x, y, wait }] in map coordinates. */
export function makeRoute(points, speed = 55, offset = 0) {
  const legs = [];
  let t = 0;
  points.forEach((p, i) => {
    const next = points[(i + 1) % points.length];
    if (p.wait) { legs.push({ from: p, to: p, start: t, dur: p.wait }); t += p.wait; }
    const dist = Math.hypot(next.x - p.x, next.y - p.y);
    if (dist > 0) { const dur = (dist / speed) * 1000; legs.push({ from: p, to: next, start: t, dur }); t += dur; }
  });
  return { legs, cycle: t, offset };
}

/** { x, y, moving, dx } at time t (ms). */
export function routeAt(route, t) {
  const local = (((t + route.offset) % route.cycle) + route.cycle) % route.cycle;
  const leg = route.legs.find(l => local < l.start + l.dur) || route.legs[route.legs.length - 1];
  const k = Math.min(1, (local - leg.start) / leg.dur);
  return {
    x: leg.from.x + (leg.to.x - leg.from.x) * k,
    y: leg.from.y + (leg.to.y - leg.from.y) * k,
    moving: leg.from !== leg.to,
    dx: leg.to.x - leg.from.x,
    dy: leg.to.y - leg.from.y,
  };
}

const P = (x, y, wait = 0) => ({ x, y, wait });
// A point inside a building, relative to its corner (so routes follow the building if it moves).
const B = id => { const b = BUILDINGS.find(x => x.id === id); return (dx, dy, wait = 0) => P(b.x + dx, b.y + dy, wait); };
const cafe = B("cafe"), rest = B("restaurant"), cloth = B("clothing"), matcha = B("matcha"), post = B("post"), apt = B("apartments"), bank = B("bank");

// The characters stay near their place: behind the counter, among the tables, by the racks.
export const NPC_ROUTES = {
  barista: makeRoute([cafe(190, 85, 7000), cafe(85, 78, 4000), cafe(190, 85, 5000), cafe(295, 82, 3500)]),
  waiter: makeRoute([
    rest(190, 85, 7000), rest(40, 85), rest(40, 168), rest(85, 168, 3500), rest(190, 200, 2500),
    rest(295, 168, 3500), rest(340, 168), rest(340, 85),
  ], 55, 4000),
  clerk: makeRoute([
    cloth(190, 85, 7000), cloth(35, 85), cloth(35, 172), cloth(95, 172, 4000), cloth(285, 172, 4000), cloth(345, 172), cloth(345, 85),
  ], 50, 9000),
  // Tom waits by the bus stop, at the corner of the square
  tourist: makeRoute([P(1530, 696, 8000), P(1560, 688, 3000), P(1512, 704, 4000)], 35),
  matcha: makeRoute([matcha(190, 85, 7000), matcha(100, 78, 3500), matcha(190, 85, 4000), matcha(290, 80, 3500)], 45, 2000),
  postal: makeRoute([post(190, 85, 7000), post(70, 30, 4000), post(190, 85, 5000), post(300, 32, 3000)], 50, 7000),
  landlord: makeRoute([apt(285, 85, 7000), apt(210, 85), apt(210, 125), apt(38, 125, 4000), apt(210, 125), apt(210, 85), apt(320, 32, 3000)], 45, 3000),
  // Rosa behind her stall in the square (only there while the market is open)
  vendor: makeRoute([P(1560, 742, 6000), P(1535, 738, 3000), P(1560, 742, 4000), P(1590, 738, 3000)], 30),
  banker: makeRoute([bank(190, 85, 8000), bank(80, 32, 4000), bank(190, 85, 5000), bank(310, 70, 3500)], 45, 5000),
  // characters of newer places bring their own route (places/<id>.js → characters[].route: [dx, dy, wait] in their
  // building, or map positions [x, y, wait] for a place without one)
  ...Object.fromEntries(CHARACTERS.filter(c => c.route).map(c => [c.id, makeRoute(c.route.map(([dx, dy, wait]) => (BUILDINGS.some(b => b.id === c.scene) ? B(c.scene)(dx, dy, wait) : P(dx, dy, wait))), c.routeSpeed || 45)])),
};

// Passers-by (not talkable): they keep to the sidewalks, the square and the park paths, so they
// never walk through buildings, benches or trees.
const north = SIDEWALK_TOP.y + 42, south = SIDEWALK_BOTTOM.y + 32;
const westWalk = STATION_WALKS[0].x + 26, lane = MAPLE_WALK.y + 18;
const ring = { x0: PLAZA.x + 60, x1: PLAZA.x + PLAZA.w - 60, y0: PLAZA.y + 150, y1: PLAZA.y + PLAZA.h - 70 };
export const WALKERS = [
  { seed: "walker-a", route: makeRoute([P(30, north, 2500), P(WORLD.width - 130, north, 2500)], 48) },
  { seed: "walker-b", route: makeRoute([P(WORLD.width - 130, south, 2000), P(30, south, 2000)], 42, 15000) },
  { seed: "walker-c", route: makeRoute([P(westWalk, south, 1500), P(westWalk, lane), P(40, lane, 3000), P(westWalk, lane), P(westWalk, south)], 44, 6000) },
  { seed: "walker-d", route: makeRoute([P(ring.x0, ring.y0, 2000), P(ring.x1, ring.y0), P(ring.x1, ring.y1, 2500), P(ring.x0, ring.y1)], 38, 30000) },
  { seed: "walker-e", route: makeRoute([P(PARK.x + 48, PARK.y + 58, 2000), P(PARK.x + PARK.w - 58, PARK.y + 58), P(PARK.x + PARK.w - 58, PARK.y + PARK.h - 52, 3000), P(PARK.x + 48, PARK.y + PARK.h - 52)], 36, 12000) },
  // crosses Main Street on the zebra crossing at the east side of the square (clear of the market stalls)
  { seed: "walker-f", route: makeRoute([P(1790, PLAZA.y + 110, 4000), P(1790, north, 1000), P(2100, north, 2500), P(1790, north)], 40, 21000) },
  // K-Town: people strolling up and down K-Town Road and along Seoul Street, stopping at the food carts
  { seed: "walker-g", route: makeRoute([P(1120, -30, 2000), P(1120, -670, 1500), P(1080, -670, 4000), P(1120, -670), P(1120, -930, 2500)], 40, 4000) },
  { seed: "walker-h", route: makeRoute([P(880, -506, 2000), P(1330, -506, 5000), P(1540, -506, 2000), P(1266, -506), P(1266, -930, 3000), P(1266, -506)], 38, 18000) },
  { seed: "walker-i", route: makeRoute([P(1262, -20, 1500), P(1262, -500, 4000), P(1150, -500), P(1150, -30, 2000)], 42, 9000) },
  // Little Tokyo (shared/littletokyo.js): strolling along Sakura Street, a stop at the vending machines and the
  // gacha machines, a visit to the shrine, a look at the shops across the street
  { seed: "walker-lt-a", route: makeRoute([P(3500, -430, 2000), P(4200, -420, 3000), P(4560, -420, 4000), P(5300, -430, 2500), P(4200, -440)], 38, 7000) },
  { seed: "walker-lt-b", route: makeRoute([P(4390, -455, 5000), P(4390, -420), P(5600, -420), P(5780, -430, 6000), P(5600, -440), P(4390, -440)], 36, 16000) },
  { seed: "walker-lt-c", route: makeRoute([P(4620, -400, 6000), P(4060, -400, 2000), P(3600, -410, 3000), P(4620, -410)], 34, 11000) },
];

/** A passer-by's random but stable outfit. */
export function walkerAppearance(seed) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = list => list[(h = (h * 1103515245 + 12345) >>> 0) % list.length];
  const free = slot => ITEMS.filter(i => i.free && i.slot === slot);
  const wear = slot => { const item = pick(free(slot)); return { itemId: item.id, color: pick(Object.keys(item.colors)) }; };
  return { look: defaultLook(seed), outfit: { top: wear("top"), bottom: wear("bottom"), shoes: wear("shoes") } };
}
