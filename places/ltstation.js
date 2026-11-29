// Little Tokyo station: where the subway from the Town Square comes out (and the way back).
//
// Place checklist
// 1. Communication unique to this place: the ticket machine and the announcement on the way back,
//    and the first bilingual (Japanese and English) signs you see when you arrive.
// 2. Real-life need or interest hook: survival hook: finding your way out of a station.
// 3. Multiplayer hook: friends who ride together arrive together.
// 4. IP-safe: a generic, fictional subway line; no real transit brands or logos.
//
// Format: see places/README.md.
import { n } from "./_kit.js";
import { LT_STATION } from "../shared/littletokyo.js";

export default {
  id: "ltstation",
  district: "littletokyo",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Little Tokyo's Metro station in Los Angeles, USA", culture: "LA Metro customs: buy a ticket at the machine or tap a transit card", menuLang: "ja" },
  name: n("Little Tokyo station", "小东京站", "リトルトーキョー駅", "리틀 도쿄역", "Estación Pequeño Tokio"),
  groups: ["!all"],
  area: { x: LT_STATION.prop.x - 20, y: LT_STATION.prop.y - 10, w: LT_STATION.prop.w + 40, h: LT_STATION.exit.y - LT_STATION.prop.y + 30 }, // (the stairs and the top of the street)
  building: null,
  interior: null,
  dialogue: { art: "street", counter: false },
  audio: { music: "littletokyo", ambience: "street", outdoor: true },
  research: { tags: ["survival", "transit", "district"] },
  props: [{ art: "subwayEntrance", ...LT_STATION.prop, solid: true, line: "#3d6bb3", group: "station" }],
  characters: [],
  tasks: [],
  items: [],
  expressions: [],
  cultureTips: [],
  // `bilingual`: Japanese, with the player's target language next to it (Japanese only for learners of Japanese)
  signs: [
    { kind: "sign", bilingual: true, x: LT_STATION.prop.x + LT_STATION.prop.w / 2, y: LT_STATION.prop.y, z: 96, group: "station", text: n("Ⓜ Subway → Town Square", "Ⓜ 地铁 → 市民广场", "Ⓜ 地下鉄 → 町の広場", "Ⓜ 지하철 → 마을 광장", "Ⓜ Metro → Plaza del pueblo") },
  ],
};
