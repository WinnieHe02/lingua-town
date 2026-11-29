// The Town Square subway entrance, on Main Street by Maple Park: the only way to Little Tokyo.
//
// Place checklist
// 1. Communication unique to this place: reading a ticket machine in the language you're learning
//    (where to, ticket or card, the fare) and the train's station announcement.
// 2. Real-life need or interest hook: survival hook: public transport in a new country.
// 3. Multiplayer hook: friends ride together to Little Tokyo (and the research compares getting
//    there by subway with walking into K-Town).
// 4. IP-safe: a generic, fictional subway line; no real transit brands or logos.
//
// Format: see places/README.md. The ride itself: shared/subway.js, server/subway.js, public/js/ui/subway.js.
import { n } from "./_kit.js";

export default {
  id: "subway",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "the Town Square subway (Metro) station in Los Angeles, USA", culture: "LA Metro customs: buy a ticket at the machine or tap a transit card, then go down to the platform", menuLang: "en" },
  name: n("Subway (Town Square)", "地铁站（市民广场）", "地下鉄（町の広場駅）", "지하철 (마을 광장역)", "Metro (Plaza del pueblo)"),
  groups: ["!all"],
  area: { x: 1930, y: 645, w: 150, h: 85 },
  building: null,
  interior: null,
  dialogue: { art: "street", counter: false },
  audio: { music: "town", ambience: "street", outdoor: true },
  research: { tags: ["survival", "transit"] },
  props: [{ art: "subwayEntrance", x: 1975, y: 652, w: 70, h: 40, solid: true, line: "#e05d5d" }],
  characters: [],
  tasks: [],
  items: [],
  expressions: [],
  cultureTips: [],
  signs: [
    { kind: "sign", x: 2010, y: 650, z: 96, text: n("Ⓜ Subway → Little Tokyo", "Ⓜ 地铁 → 小东京", "Ⓜ 地下鉄 → リトルトーキョー", "Ⓜ 지하철 → 리틀 도쿄", "Ⓜ Metro → Pequeño Tokio") },
  ],
};
