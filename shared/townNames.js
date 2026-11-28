// The one list of names for places and people in town: what the signs, the map, the tasks and the
// characters all call them. Shared by the server (the characters' instructions) and the browser
// (the town map, tappable names in task text, the Town residents page).
import { BUILDINGS, PLAZA, PARK, CAMPUS, MARKET, STREET_NAMES, MAPLE_LANE, STATION_ROAD, STREET, BUS_STOP, doorOf } from "./world.js";
import { PLACES, CHARACTERS, DISTRICTS, AREA_PLACES, placeById, districtOfPlace } from "./places.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const BUS_STOP_NAME = n("Bus stop", "公交站", "バス停", "버스 정류장", "Parada de autobús");
const ICON = { cafe: "☕", restaurant: "🍜", clothing: "👕", matcha: "🍵", post: "📮", apartments: "🏠", bank: "🏦",
  drivethru: "🚗", tacotruck: "🌮", albumstore: "💿", kmart: "🏪", market: "🏮", street: "🚏", plaza: "⛲", park: "🦆",
  campus: "🎓", ktown: "🏮", subway: "🚇", ltstation: "🚇", littletokyo: "⛩️",
  wagashi: "🍡", ramen: "🍜", animestore: "🎐", izakaya: "🏮", shrine: "⛩️", vending: "🥤" };
export const placeIcon = id => ICON[id] || "📍";

const center = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/**
 * Every named place on the map: { id, kind, name, x, y, rect? }. kind: "building" (a shop or
 * office you walk into), "area" (an outdoor place: a lot, a truck, the square…), "street", "district".
 * x, y is where the label goes (map coordinates).
 */
export const TOWN_PLACES = [
  ...BUILDINGS.map(b => ({ id: b.id, kind: "building", name: b.name, ...center(b), rect: b, door: doorOf(b).outside })),
  ...AREA_PLACES.filter(a => !DISTRICTS[a.id] && !BUILDINGS.some(b => b.id === a.id)).map(a => ({ id: a.id, kind: "area", name: a.name, ...center(a.area), rect: a.area })),
  { id: "street", kind: "area", name: BUS_STOP_NAME, x: BUS_STOP.x + BUS_STOP.w / 2, y: BUS_STOP.y + 30 },
  { id: "plaza", kind: "area", name: PLAZA.name, x: PLAZA.x + PLAZA.w / 2, y: PLAZA.y + PLAZA.h * 0.62, rect: PLAZA },
  { id: "park", kind: "area", name: PARK.name, ...center(PARK), rect: PARK },
  { id: "market", kind: "area", name: MARKET.name, ...center(MARKET), rect: MARKET },
  { id: "campus", kind: "area", name: CAMPUS.name, ...center(CAMPUS), rect: CAMPUS },
  { id: "mainstreet", kind: "street", name: STREET_NAMES.street, x: 1700, y: STREET.y + STREET.h / 2 },
  { id: "station", kind: "street", name: STREET_NAMES.station, x: STATION_ROAD.x + STATION_ROAD.w / 2, y: 1150 },
  { id: "maple", kind: "street", name: STREET_NAMES.maple, x: 640, y: MAPLE_LANE.y + MAPLE_LANE.h / 2 },
  // places on the map that aren't places of their own (yet): places/<id>.js → landmarks
  ...PLACES.flatMap(p => (p.landmarks || []).map(l => ({ id: l.id, kind: l.kind || "area", name: l.name, ...center(l.rect), rect: l.rect }))),
  // (district names go just inside their gateway, clear of the shops; a subway-only one at the top)
  ...Object.values(DISTRICTS).filter(d => d.area).map(d => ({ id: d.id, kind: "district", name: d.name,
    ...(d.arrive ? { x: d.area.x + d.area.w / 2, y: d.area.y + 50 } : { x: d.area.x + 150, y: d.area.y + d.area.h - 80 }), rect: d.area })),
];
export const townPlace = id => TOWN_PLACES.find(p => p.id === id) || null;

// ---------------------------------------------------------------- people
// job titles inside a sentence: "the building manager" (all lower case in English, the first letter in Spanish)
const lower = (s, lang) => !s ? s : lang === "en" ? s.toLowerCase() : lang === "es" ? s[0].toLowerCase() + s.slice(1) : s;
/** A character's name (e.g. "Mrs. Park") in a language. */
export const personName = (c, lang) => c?.person?.[lang] || c?.name?.[lang] || "";
/** A character's job ("Building Manager") in a language. */
export const roleName = (c, lang) => c?.name?.[lang] || "";
/** The place a character works at, by name. */
export const workplaceName = (c, lang) => (townPlace(c?.scene)?.name || placeById(c?.scene)?.name)?.[lang] || "";

const INTRO = n("{name}, the {role} at {place}", "{place}的{role}{name}", "{place}の{role}、{name}", "{place}의 {role} {name}", "{name}, {role} ({place})");
// English places that are common nouns take "the"
const THE = new Set(["restaurant", "cafe", "clothing", "post", "bank", "street", "plaza", "market", "matcha"]);
const NO_ROLE = n("{name} ({place})", "{place}的{name}", "{place}の{name}", "{place}의 {name}", "{name} ({place})");
const ROLE_ONLY = n("{name}, the {role}", "{role}{name}", "{role}の{name}", "{role} {name}", "{name}, {role}");
/**
 * "Mrs. Park, the building manager at Maple Apartments", in a language. With place: false, just
 * "Mrs. Park, the building manager" (for text that already says where).
 */
export function introOf(npcId, lang, { place: withPlace = true } = {}) {
  const c = CHARACTERS.find(x => x.id === npcId);
  if (!c) return "";
  const name = personName(c, lang), role = roleName(c, lang);
  const place = (lang === "en" && THE.has(c.scene) ? "the " : "") + workplaceName(c, lang);
  // (a name that already says the job, like 박 관리인님, doesn't need it twice)
  if (!withPlace) return name.includes(role) ? name : (ROLE_ONLY[lang] || ROLE_ONLY.en).replace("{name}", name).replace("{role}", lower(role, lang));
  if (name.includes(role)) return (NO_ROLE[lang] || NO_ROLE.en).replace("{name}", name).replace("{place}", place);
  return (INTRO[lang] || INTRO.en).replace("{name}", name).replace("{role}", lower(role, lang)).replace("{place}", place);
}

/** A vague hint of where a character is (for people you haven't met yet). */
export function whereHint(npcId) {
  const c = CHARACTERS.find(x => x.id === npcId);
  const district = districtOfPlace(c?.scene);
  if (district !== "main") return { key: "district", name: DISTRICTS[district].name };
  const p = townPlace(c?.scene);
  const at = p?.door || p || { x: c?.x, y: c?.y };
  // the nearest street or open area
  const streets = TOWN_PLACES.filter(t => t.kind === "street" || ["plaza", "park"].includes(t.id));
  const near = streets.map(s => [s, Math.hypot(s.x - at.x, s.y - at.y)]).sort((a, b) => a[1] - b[1])[0]?.[0];
  return { key: "near", name: near?.name };
}

// ---------------------------------------------------------------- for the characters' instructions
/** The names block for a character's system prompt, in the language the player is learning. */
export function townNamesBlock(target) {
  const places = TOWN_PLACES.filter(p => p.name?.[target]).map(p => `- ${p.name.en} → ${p.name[target]}`);
  const people = CHARACTERS.filter(c => c.person && c.id !== "fansign").map(c => `- ${c.person.en} (${c.name.en}, ${townPlace(c.scene)?.name.en || c.scene}) → ${introOf(c.id, target)}`);
  return `# Names in town (the signs and the town map use exactly these)
When you name a place, use its name exactly as written after the arrow, in the language you're speaking; never translate or invent your own version of a place name.
${places.join("\n")}
When you mention one of these people for the first time in a conversation, say who they are and where they work, like this (after the arrow); after that, the name alone is fine:
${people.join("\n")}
`;
}
