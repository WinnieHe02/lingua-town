// World layout shared by the server (proximity, NPC positions) and the browser (drawing, collisions).
// Served to the browser at /shared/world.js.
import { BUILDING_LIST, NPC_LIST, AREA_PLACES, DISTRICTS } from "./places.js";

export const TILE = 32;
// The map runs from y = top (negative: the districts behind the north gateway) to height.
export const KTOWN = DISTRICTS.ktown.area;
export const WORLD = { width: 2400, height: 1560, top: KTOWN.y };

// How close (px) you must be to talk to an NPC or player with E.
export const TALK_RANGE = 80;

// Proximity chat: only players within this distance (px) hear you.
export const CHAT_RANGE = 240;
// "Language partner" indicator shows for matching players you can chat with.
export const PARTNER_RANGE = CHAT_RANGE;

// Players pick any native language and any other one to learn. "name" is the language's name in
// each interface language; "badge" is its own name, shown on name tags.
export const LANGUAGES = {
  en: { code: "en", badge: "English", name: { en: "English", zh: "英语", ja: "英語", ko: "영어", es: "inglés" } },
  zh: { code: "zh", badge: "中文", name: { en: "Chinese", zh: "中文", ja: "中国語", ko: "중국어", es: "chino" } },
  ja: { code: "ja", badge: "日本語", name: { en: "Japanese", zh: "日语", ja: "日本語", ko: "일본어", es: "japonés" } },
  ko: { code: "ko", badge: "한국어", name: { en: "Korean", zh: "韩语", ja: "韓国語", ko: "한국어", es: "coreano" } },
  es: { code: "es", badge: "Español", name: { en: "Spanish", zh: "西班牙语", ja: "スペイン語", ko: "스페인어", es: "español" } },
};
export const LANG_IDS = Object.keys(LANGUAGES);

export const LEVELS = [
  { id: 1, key: "beginner", name: { en: "Beginner", zh: "初级", ja: "初級", ko: "초급", es: "Principiante" } },
  { id: 2, key: "intermediate", name: { en: "Intermediate", zh: "中级", ja: "中級", ko: "중급", es: "Intermedio" } },
  { id: 3, key: "advanced", name: { en: "Advanced", zh: "高级", ja: "上級", ko: "고급", es: "Avanzado" } },
];

export const AVATAR_COLORS = ["#ff8fa3", "#ffb86b", "#ffd166", "#7bd389", "#5ec8e5", "#8fa8ff", "#c39bff", "#f4a6d7"];

// The town, top-down (north = up; the game shows it rotated 45° in the isometric view):
//
//   T T T T T T T T T T T T T T T | G | T T T T T T T T T T T T T
//   [RESTAURANT] [ CAFE ] terrace | S | flowers [ MATCHA ] [CLOTHING]
//   ======================= MAIN STREET ====#===================== U (University gate)
//    houses   flowers          | T |[BUS] PLAZA (fountain)   PARK (pond)
//    houses  [ POST ]>         | A |       market & events
//   [MAPLE APTS] house [BANK]> | T |
//   ====== MAPLE LANE =========+ I |  trees
//
// Every entrance faces south or east (towards the camera), so tall back walls (north / west)
// never hide anyone in front of them; behind them there are flower beds, hedges or gardens.
// Buildings are open rooms seen from above: 4 walls with a door gap. x, y, w, h describe the outer
// edge; "door" is the gap width, on the south wall (doorSide "south") or the east wall ("east").
// Each building comes from its place config (places/<id>.js → building).
export const BUILDINGS = BUILDING_LIST;

// Streets (map rectangles). Main Street runs east–west; Station Road north–south through the
// crossroads (with the bus stop); Maple Lane leads west from Station Road to the apartments.
export const STREET = { y: 470, h: 110 };                // Main Street
export const SIDEWALK_TOP = { y: 400, h: 70 };
export const SIDEWALK_BOTTOM = { y: 580, h: 60 };
export const STATION_ROAD = { x: 1140, w: 100 };         // the whole height of the map
export const STATION_WALKS = [{ x: 1100, w: 40 }, { x: 1240, w: 40 }];
export const MAPLE_LANE = { x: 0, w: 1100, y: 1440, h: 56 };
export const MAPLE_WALK = { x: 0, w: 1100, y: 1404, h: 36 };

// Open spaces.
export const PLAZA = { x: 1280, y: 640, w: 560, h: 660,
  name: { en: "Town Square", zh: "市民广场", ja: "町の広場", ko: "마을 광장", es: "Plaza del pueblo" } };
export const FOUNTAIN = { x: 1560, y: 980, r: 62 };
export const PARK = { x: 1880, y: 640, w: 520, h: 660,
  name: { en: "Maple Park", zh: "枫叶公园", ja: "メープル公園", ko: "메이플 공원", es: "Parque Arce" } };
export const POND = { x: 2130, y: 960, rx: 130, ry: 86 };
export const TERRACE = { x: 920, y: 200, w: 175, h: 190 };   // the café's outdoor tables
export const BUS_STOP = { x: 1292, y: 648, w: 150, h: 16 };
// Decorative houses around Maple Apartments (not enterable).
export const HOUSES = [
  { x: 40, y: 690, w: 170, h: 120, wall: "#f6e3c8", roof: "#d9734e" },
  { x: 290, y: 700, w: 160, h: 115, wall: "#e8f0f7", roof: "#5b8fc2" },
  { x: 60, y: 900, w: 150, h: 120, wall: "#f2ead9", roof: "#7fa35b" },
  { x: 320, y: 920, w: 160, h: 110, wall: "#fbe7e0", roof: "#c96a52" },
];

// The gateway at the north end of Station Road: walk through it into K-Town (no loading, same map).
export const NORTH_GATE = { x: 1140, y: 0, w: 100, h: 30, name: DISTRICTS.ktown.name };

const WALL = 14;

/** Where a building's door is: the gap on its wall, and a point just outside it. */
export function doorOf(b) {
  if (b.doorSide === "east") {
    const y0 = b.y + (b.doorAt ?? b.h / 2) - b.door / 2;
    return { side: "east", x0: b.x + b.w, x1: b.x + b.w, y0, y1: y0 + b.door, outside: { x: b.x + b.w + 30, y: y0 + b.door / 2 } };
  }
  const x0 = b.x + (b.w - b.door) / 2;
  return { side: "south", x0, x1: x0 + b.door, y0: b.y + b.h, y1: b.y + b.h, outside: { x: x0 + b.door / 2, y: b.y + b.h + 30 } };
}

// Solid rectangles players collide with: building walls (with door gaps) and counters.
export function buildColliders() {
  const rects = [];
  for (const b of BUILDINGS) {
    const d = doorOf(b);
    rects.push({ x: b.x, y: b.y, w: b.w, h: WALL });                                // top
    rects.push({ x: b.x, y: b.y, w: WALL, h: b.h });                                // left
    if (d.side === "south") {
      rects.push({ x: b.x + b.w - WALL, y: b.y, w: WALL, h: b.h });                 // right
      rects.push({ x: b.x, y: b.y + b.h - WALL, w: d.x0 - b.x, h: WALL });          // bottom, left of the door
      rects.push({ x: d.x1, y: b.y + b.h - WALL, w: b.x + b.w - d.x1, h: WALL });    // bottom, right of the door
    } else {
      rects.push({ x: b.x, y: b.y + b.h - WALL, w: b.w, h: WALL });                 // bottom
      rects.push({ x: b.x + b.w - WALL, y: b.y, w: WALL, h: d.y0 - b.y });           // right, above the door
      rects.push({ x: b.x + b.w - WALL, y: d.y1, w: WALL, h: b.y + b.h - d.y1 });    // right, below the door
    }
    rects.push({ ...counterOf(b), counter: true });
  }
  rects.push({ ...BUS_STOP });
  return rects;
}

export function counterOf(b) {
  if (b.counter) return { x: b.x + b.counter.dx, y: b.y + b.counter.dy, w: b.counter.w, h: b.counter.h };
  return { x: b.x + 60, y: b.y + 110, w: b.w - 120, h: 26 };
}

/** Solid land north of the town (y < 0): everything outside the districts, and below a district that stops short of y = 0. */
function northSolids() {
  const areas = Object.values(DISTRICTS).filter(d => d.area && !d.arrive).map(d => d.area).sort((a, b) => a.x - b.x);
  const out = [];
  let x = 0;
  for (const a of areas) {
    if (a.x > x) out.push({ x, y: WORLD.top, w: a.x - x, h: -WORLD.top });
    if (a.y + a.h < 0) out.push({ x: a.x, y: a.y + a.h, w: a.w, h: -(a.y + a.h) });
    x = Math.max(x, a.x + a.w);
  }
  if (x < WORLD.width) out.push({ x, y: WORLD.top, w: WORLD.width - x, h: -WORLD.top });
  return out;
}

/**
 * Everything else that's solid outdoors (hedges, flower beds, houses, the fountain, the pond,
 * the edges of the map). Trees, benches and other decorations add their own small colliders.
 */
export function outdoorSolids() {
  const W = WORLD.width, H = WORLD.height;
  return [
    // behind the north row (the gateway in the middle is open)
    { x: 0, y: 0, w: STATION_ROAD.x - 40, h: 88 }, { x: STATION_ROAD.x + STATION_ROAD.w + 40, y: 0, w: W, h: 88 },
    // north of the town, only the districts are open (and only K-Town joins the town: Little Tokyo is walled off, subway only)
    ...northSolids(),
    // hedges between the north-row buildings, and the flower beds behind Matcha House's west wall
    { x: 440, y: 88, w: 80, h: 300 }, { x: 1280, y: 88, w: 120, h: 300 }, { x: 1780, y: 88, w: 80, h: 300 },
    { x: 2240, y: 88, w: W - 2240, h: 300 },
    // the café terrace's far side
    { x: 900, y: 88, w: 200, h: 100 },
    // flower beds between Main Street and the Post Office's back wall; hedge between Post and Bank
    { x: 690, y: 652, w: 400, h: 118 }, { x: 690, y: 1062, w: 400, h: 56 },
    // gardens west of the Post Office / Bank (in the shadow of their tall west walls)
    { x: 540, y: 800, w: 150, h: 250 },
    // decorative houses
    ...HOUSES.map(h => ({ x: h.x, y: h.y, w: h.w, h: h.h })),
    // the fountain and the pond
    { x: FOUNTAIN.x - FOUNTAIN.r, y: FOUNTAIN.y - FOUNTAIN.r * 0.8, w: FOUNTAIN.r * 2, h: FOUNTAIN.r * 1.6 },
    { x: POND.x - POND.rx, y: POND.y - POND.ry * 0.8, w: POND.rx * 2, h: POND.ry * 1.6 },
    // the south edge below Maple Lane
    { x: 0, y: MAPLE_LANE.y + MAPLE_LANE.h + 10, w: STATION_ROAD.x - 40, h: H },
  ];
}

// NPCs: where each character stands, from the place configs (places/<id>.js → characters).
// Personas and AI prompts stay on the server.
export const NPCS = NPC_LIST;

// Where new players appear: the town square, by the bus stop.
export const SPAWN = { x: 1560, y: 820 };

// The University gate at the east end of Main Street (newcomers find their way here).
export const CAMPUS = {
  x: 2300, y: 400, w: 100, h: 240,
  name: { en: "Riverside University", zh: "河畔大学", ja: "リバーサイド大学", ko: "리버사이드 대학교", es: "Universidad Riverside" },
};

// The evening street market: stalls in the town square.
export const MARKET = {
  x: 1360, y: 700, w: 400, h: 120,
  name: { en: "Evening street market", zh: "傍晚街头市集", ja: "夕方の屋台市", ko: "저녁 야시장", es: "Mercadillo nocturno" },
};

const OUTDOOR = {
  street: { en: "Main Street", zh: "大街", ja: "大通り", ko: "큰길", es: "Calle Mayor" },
  station: { en: "Station Road", zh: "车站路", ja: "駅前通り", ko: "역전로", es: "Calle de la Estación" },
  maple: { en: "Maple Lane", zh: "枫叶巷", ja: "メープル通り", ko: "메이플 길", es: "Callejón Arce" },
  plaza: PLAZA.name,
  park: PARK.name,
};
export const STREET_NAMES = OUTDOOR;

/** Keep a map position on the map (including the districts north of the town). */
/** The walkable rectangle a map position belongs to: a district you only reach by subway (Little Tokyo, off the edge of the town map), or the town. */
export function regionAt(x, y) {
  const d = Object.values(DISTRICTS).find(d => d.arrive && d.area && x >= d.area.x && x <= d.area.x + d.area.w && y >= d.area.y && y <= d.area.y + d.area.h);
  return d ? { id: d.id, ...d.area } : { id: "main", x: 0, y: WORLD.top, w: WORLD.width, h: WORLD.height - WORLD.top };
}
/**
 * Keep a map position on the map (the town with K-Town, or a subway-only district it's already in).
 * `from`: where they are now; a step stays in that region (nobody walks out of Little Tokyo).
 */
export function clampToWorld(x, y, from = null) {
  const r = from ? regionAt(from.x, from.y) : regionAt(x, y);
  return { x: Math.min(Math.max(x, r.x), r.x + r.w), y: Math.min(Math.max(y, r.y), r.y + r.h) };
}

const inside = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** Which place a map position is in: a building id, "campus", "plaza", "park" or a street, with its name. */
export function placeOf(x, y) {
  const b = BUILDINGS.find(b => inside(b, x, y));
  if (b) return { id: b.id, name: b.name };
  const a = AREA_PLACES.find(a => inside(a.area, x, y)); // e.g. the drive-through lot
  if (a) return { id: a.id, name: a.name };
  if (x >= CAMPUS.x && y >= SIDEWALK_TOP.y && y <= SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h) return { id: "campus", name: CAMPUS.name };
  if (inside(PLAZA, x, y)) return { id: "plaza", name: PLAZA.name };
  if (inside(PARK, x, y) || (x > STATION_ROAD.x + STATION_ROAD.w && y > PLAZA.y + PLAZA.h)) return { id: "park", name: PARK.name };
  if (y >= MAPLE_WALK.y - 20 && x < STATION_ROAD.x) return { id: "maple", name: OUTDOOR.maple };
  if (x >= STATION_WALKS[0].x - 10 && x <= STATION_ROAD.x + STATION_ROAD.w + 50 && (y < SIDEWALK_TOP.y || y > SIDEWALK_BOTTOM.y + SIDEWALK_BOTTOM.h)) return { id: "station", name: OUTDOOR.station };
  return { id: "street", name: OUTDOOR.street };
}

/** A place's name in every language, from placeOf's id. */
export function placeName(id) {
  return BUILDINGS.find(b => b.id === id)?.name || (id === "campus" ? CAMPUS.name : OUTDOOR[id]) || null;
}
