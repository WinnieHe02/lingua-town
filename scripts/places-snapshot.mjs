// Dumps everything the place configs feed (buildings, characters, personas, tasks, items,
// expressions, signs, audio, lookup tables) to a JSON file, sorted, so two versions can be compared.
//   node scripts/places-snapshot.mjs out.json
import fs from "node:fs";
const world = await import("../shared/world.js");
const { NPC_PERSONAS } = await import("../server/npcs.js");
const { CONSUMABLES, deliverableIds } = await import("../shared/consumables.js");
const { EXPRESSIONS } = await import("../shared/expressions.js");
const { TOWN_TEXT } = await import("../shared/townText.js");
let audio = {}; try { audio = await import("../public/js/audioConfig.js"); } catch { const { PLACES } = await import("../shared/places.js"); audio = { PLACE_AUDIO: { ...Object.fromEntries(PLACES.filter(p => p.audio).map(p => [p.id, { music: p.audio.music, ambience: p.audio.ambience }])), ...Object.fromEntries(["park","campus","plaza","station","maple"].map(k => [k, { music: "town", ambience: "street" }])) } }; }
let tasks;
try { tasks = (await import("../shared/places.js")).TASK_TEMPLATES; if (!tasks.length) throw 0; }
catch { tasks = JSON.parse(fs.readFileSync(new URL("../data/tasks.json", import.meta.url))).templates; }
const byId = a => [...a].sort((x, y) => x.id.localeCompare(y.id));
const norm = v => JSON.parse(JSON.stringify(v));
const PLACES = ["cafe", "restaurant", "clothing", "matcha", "post", "bank", "apartments", "street", "market"];
const snap = {
  buildings: norm(world.BUILDINGS),
  npcs: norm(world.NPCS),
  personas: norm(NPC_PERSONAS),
  tasks: norm(byId(tasks)),
  consumables: norm(byId(CONSUMABLES)),
  deliverable: Object.fromEntries(PLACES.map(p => [p, deliverableIds(p).sort()])),
  deliverableEvents: Object.fromEntries(PLACES.map(p => [p, deliverableIds(p, ["lunar_new_year", "thanksgiving"]).sort()])),
  expressions: norm(byId(EXPRESSIONS.map(e => ({ ...e, places: [...e.places].sort() })))),
  townText: norm(TOWN_TEXT).map(t => JSON.stringify(t)).sort(),
  audioFiles: norm(audio.AUDIO_FILES ?? null),
  placeAudio: norm(audio.PLACE_AUDIO),
};
try {
  const P = await import("../shared/places.js");
  snap.derived = norm(P.derivedTables());
} catch (e) { snap.derived = null; }
fs.writeFileSync(process.argv[2], JSON.stringify(snap, null, 1));
console.log("wrote", process.argv[2], Object.fromEntries(Object.entries(snap).map(([k, v]) => [k, Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : v])));
