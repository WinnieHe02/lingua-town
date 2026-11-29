// Read-only views of the place configs (places/*.js), shared by the server and the browser.
// Everything that used to be a hand-written table per place (buildings, characters, items,
// expressions, signs, which places serve food…) is derived here.
import { PLACE_LIST, COMMON_EXPRESSIONS, DISTRICTS } from "../places/index.js";

export { DISTRICTS };

const strip = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export const PLACES = PLACE_LIST;
export const PLACE_IDS = PLACES.map(p => p.id);
const BY_ID = new Map(PLACES.map(p => [p.id, p]));
export const placeById = id => BY_ID.get(id) || null;

/** Is this place in a group ("food", "shop"…)? Every place is in "all", unless its groups say "!all". */
export const inGroup = (placeId, group) => group === "all"
  ? BY_ID.has(placeId) && !placeById(placeId).groups?.includes("!all")
  : Boolean(placeById(placeId)?.groups?.includes(group));
export const placesInGroup = group => PLACE_IDS.filter(id => inGroup(id, group));

/** All characters, each with its place id (`scene`), in their fixed order. */
// `person` is the character's own name ("Mrs. Park"); `name` is their job ("Building Manager").
export const CHARACTERS = PLACES.flatMap(p => (p.characters || []).map(c => ({ ...c, person: c.person || c.persona?.displayName || null, scene: p.id })))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
export const characterById = id => CHARACTERS.find(c => c.id === id) || null;
/** The place a character works at. */
export const placeOfCharacter = npcId => characterById(npcId)?.scene ?? null;
/** The first character at a place (who tasks there are done with). */
export const characterAt = placeId => CHARACTERS.find(c => c.scene === placeId)?.id ?? null;

/** world.js BUILDINGS: places with a building. */
export const BUILDING_LIST = PLACES.filter(p => p.building).map(p => ({ id: p.id, ...p.building, name: p.name }));
/** world.js NPCS: where each character stands. */
export const NPC_LIST = CHARACTERS.map(c => strip({ id: c.id, scene: c.scene, x: c.x, y: c.y, color: c.color, hat: c.hat, event: c.event, stations: c.stations, name: c.name, person: c.person }));

/** Places that cover an outdoor area (e.g. the drive-through lot): [{ id, area }]. */
export const AREA_PLACES = PLACES.filter(p => p.area).map(p => ({ id: p.id, area: p.area, name: p.name }));
/** The drive-through geometry of a place (places/<id>.js → drive), or null. */
export const driveOf = placeId => placeById(placeId)?.drive || null;
/** The (first) drive-through place. */
export const DRIVE_THRU = PLACES.find(p => p.drive) || null;

/** Things drawn in town for a place (a taco truck, a billboard…): [{ art, x, y, w, h, solid?, place }]. */
export const PLACE_PROPS = PLACES.flatMap(p => (p.props || []).map(pr => ({ ...pr, place: p.id })));

/** Items characters hand over, each with its place. */
export const PLACE_ITEMS = PLACES.flatMap(p => (p.items || []).map(i => ({ ...i, place: p.id })));

/** Curated expressions with their place groups ("@food"…) turned into place ids. */
const expand = places => [...new Set((places || []).flatMap(x => x.startsWith("@") ? placesInGroup(x.slice(1)) : [x]))];
export const PLACE_EXPRESSIONS = [
  ...COMMON_EXPRESSIONS,
  ...PLACES.flatMap(p => (p.expressions || []).map(e => ({ ...e, places: e.places || [p.id] }))),
].map(e => ({ ...e, places: expand(e.places) }));

/** Signs, menus and posters that belong to a place. */
export const PLACE_SIGNS = PLACES.flatMap(p => (p.signs || []).map(s => ({ ...s, place: p.id })));

/** Task templates (server only: the browser's copy has none), each with its place as `scene`. */
export const TASK_TEMPLATES = PLACES.flatMap(p => (p.tasks || []).map(t => ({ ...t, scene: p.id })));

/** How handing things over works at a place: { kind: "food" | "post", misorders } or null. */
export const handoverOf = placeId => placeById(placeId)?.handover || null;
/** Places whose character hands things over during a conversation: character id -> place id. */
export const DELIVERY_PLACE_OF = Object.fromEntries(CHARACTERS.filter(c => handoverOf(c.scene)).map(c => [c.id, c.scene]));

/** Static culture tips for a place (shown and given to the culture guide). */
export const cultureTipsOf = placeId => placeById(placeId)?.cultureTips || [];
/** A character's extra speaking rules for a player learning `target` (or ""): the district's, then their own. */
export function speakingRulesOf(npcId, target) {
  const c = characterById(npcId);
  const pick = s => (s ? s[target] ?? s.default ?? "" : "");
  return [pick(DISTRICTS[placeById(c?.scene)?.district]?.speaking), pick(c?.speaking)].filter(Boolean).join("\n");
}

// ---------------------------------------------------------------- districts
const insideRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
/** Which district a map position is in ("main" outside every district's area). */
export const districtOf = (x, y) => Object.values(DISTRICTS).find(d => d.area && insideRect(d.area, x, y))?.id || "main";
export const districtOfPlace = placeId => placeById(placeId)?.district || "main";

/**
 * A sign's text for a player learning `target`. A `bilingual` sign in a district with its own sign
 * language (K-Town: Korean) shows that language, plus the target language unless that's the same.
 */
export function signLine(sign, target, placeId = sign.place) {
  const own = DISTRICTS[districtOfPlace(placeId)]?.signLang;
  const t = sign.text?.[target] ?? sign.text?.en ?? "";
  // `original`: a culture-specific place's own sign (e.g. the taco truck's Spanish menu), kept as it is for everyone,
  // with the player's target-language reading next to it (unless they're learning that language)
  if (sign.original) return target === sign.originalLang || !sign.text?.[target] ? sign.original : `${sign.original} · ${sign.text[target]}`;
  if (sign.localOnly && own && sign.text?.[own]) return sign.text[own]; // (a scenery shop's sign: the district's language only; tap to read it)
  if (!sign.bilingual || !own || !sign.text?.[own]) return t;
  return target === own ? sign.text[own] : `${sign.text[own]} · ${t}`;
}
/**
 * The sign as drawn: like signLine, but a long bilingual sign is stacked on two lines (the district's
 * language above, the target language below) so it stays narrow and doesn't reach over its neighbours.
 */
export function signLines(sign, target, placeId = sign.place) {
  const line = signLine(sign, target, placeId);
  if (sign.original) return line === sign.original ? line : `${sign.original}\n${line.slice(sign.original.length + 3)}`; // (the original above, the reading below)
  const own = DISTRICTS[districtOfPlace(placeId)]?.signLang;
  // (split only where signLine joined the two languages: a sign's own text may contain " · " too)
  if (line.length <= 14 || !own || target === own || !line.startsWith(`${sign.text[own]} · `)) return line;
  return `${sign.text[own]}\n${line.slice(sign.text[own].length + 3)}`;
}
/**
 * Where a place really is: { where, culture, menuLang }. Fixed facts, never the language the player is
 * learning: the whole game is set in Los Angeles, USA (prices in US dollars). The place's own `setting`,
 * or its district's. `menuLang`: the language its menus and signs are really written in.
 */
export function settingOf(placeId) {
  const p = placeById(placeId);
  const d = DISTRICTS[p?.district || districtOfPlace(placeId)] || DISTRICTS.main;
  return { ...DISTRICTS.main.setting, ...(d.setting || {}), ...(p?.setting || {}) };
}
/** The setting, written out for a prompt: the same words for characters, culture tips and the playtester. */
export const settingLine = placeId => {
  const s = settingOf(placeId);
  return `${s.where}. Local culture: ${s.culture}. Prices are in US dollars.`;
};

/** A place's research tags. */
export const researchTagsOf = placeId => placeById(placeId)?.research?.tags || [];

/** The tables above in one object (for scripts/places-snapshot.mjs). */
export function derivedTables() {
  return {
    sceneNpc: Object.fromEntries(PLACE_IDS.filter(characterAt).map(id => [id, characterAt(id)])),
    deliveryPlaceOf: DELIVERY_PLACE_OF,
    food: placesInGroup("food"),
    planks: PLACES.filter(p => p.interior?.floor === "planks").map(p => p.id),
    handoverFood: PLACE_IDS.filter(id => handoverOf(id)?.kind === "food"),
  };
}
