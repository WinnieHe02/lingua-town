// K-Town: the streets of the mini Korean district behind the gateway at the north end of Station Road.
//
// Place checklist
// 1. Communication unique to this place: a Korean diaspora neighbourhood: Korean-and-local signage to
//    read, and characters who code-switch (a few Korean words in your target language), or, for
//    learners of Korean, a full immersion zone where everything is in Korean.
// 2. Real-life need or interest hook: interest / motivation hook (K-pop, Korean food) with real-life
//    reading practice (signs, menus).
// 3. Multiplayer hook: a lively hangout area players walk to together; the album store's photocard
//    trading (Milestone 5) and the convenience store (Milestone 6) are here.
// 4. IP-safe: all shops, signs and the background music are fictional / original (the music is
//    synthesized by scripts/make-audio.mjs, CC0). No real brands, idols, songs or logos.
//
// Format: see places/README.md. The district itself (area, gate, language rules) is in places/_districts.js.
import { n } from "./_kit.js";
import { DISTRICTS } from "./_districts.js";

const A = DISTRICTS.ktown.area; // x 860–1560, y -950–0
// the two streets: K-Town Road (north–south, continuing Station Road) and Seoul Street (east–west)
export const KTOWN_ROAD = { x: 1140, y: A.y, w: 100, h: -A.y };
export const SEOUL_ST = { x: A.x, y: -630, w: A.w, h: 80 };

export default {
  id: "ktown",
  district: "ktown",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Koreatown (K-Town), Los Angeles, USA", culture: "a Korean-American neighbourhood: Korean and English signs, Korean shops and food", menuLang: "ko" },
  name: DISTRICTS.ktown.name,
  groups: ["!all"],
  area: A,
  building: null,
  interior: null,
  dialogue: { art: "street", counter: false },
  audio: { music: "ktown", ambience: "ktown", outdoor: true },
  research: { tags: ["interest", "district"] },
  // the streets (public/js/isoTown.js → ktownStreets) and everything standing on them (PROP_ART)
  streets: { road: KTOWN_ROAD, cross: SEOUL_ST },
  // Layout (checked by scripts/check-layout.mjs ktown: nothing may overlap on screen). North of Seoul Street:
  // Bom Records and Dalbit 24. South of it, set well back from the gateway: three small shopfronts you can't
  // enter (Korean BBQ, karaoke, fried chicken), two street-food carts on the sidewalk, lanterns and ginkgo trees.
  props: [
    { art: "ktownGate", x: 1100, y: -12, w: 180, h: 16, group: "gate" },
    // shopfronts you can't enter (yet): Korean BBQ, karaoke, fried chicken
    { art: "shopfront", x: 880, y: -470, w: 150, h: 100, wall: "#c98fb8", roof: "#7a4d6e", solid: true },
    { art: "shopfront", x: 1290, y: -500, w: 110, h: 100, wall: "#8fa3d9", roof: "#4d5d8a", solid: true },
    { art: "shopfront", x: 1450, y: -250, w: 100, h: 100, wall: "#e3a07a", roof: "#9a5a3a", solid: true },
    // street-food carts with steam on Seoul Street's south sidewalk
    { art: "foodCart", x: 1066, y: -538, w: 54, h: 26, color: "#e05d5d", food: "#e8462e", solid: true },
    { art: "foodCart", x: 1430, y: -538, w: 54, h: 26, color: "#f2b84b", food: "#c98b5a", solid: true },
    // paper lanterns strung from the gateway
    { art: "lanterns", x: 1110, y: -30, w: 160, h: 4, group: "gate" },
    // ginkgo trees at the edges
    { art: "ginkgo", x: 900, y: -260, w: 16, h: 16, solid: true },
    { art: "ginkgo", x: 880, y: -60, w: 16, h: 16, solid: true },
  ],
  characters: [],
  tasks: [],
  items: [],
  expressions: [],
  cultureTips: [],
  // `bilingual`: shown in Korean, with the player's target language next to it (Korean only for learners of Korean)
  signs: [
    { kind: "neon", bilingual: true, x: 1190, y: -4, z: 150, color: "#ff6ec7", text: n("K-Town", "韩国城", "コリアタウン", "코리아타운", "Barrio coreano") },
    { kind: "street", bilingual: true, x: 1260, y: -160, z: 30, text: n("K-Town Road", "韩国城路", "コリアタウン通り", "코리아타운로", "Calle K-Town") },
    { kind: "street", bilingual: true, x: 880, y: -580, z: 20, text: n("Seoul Street", "首尔街", "ソウル通り", "서울길", "Calle Seúl") },
    { kind: "neon", bilingual: true, x: 955, y: -370, z: 70, color: "#ff6b6b", text: n("Korean BBQ", "韩式烤肉", "韓国焼肉", "고기 구이", "Barbacoa coreana") },
    { kind: "neon", bilingual: true, x: 1345, y: -400, z: 70, color: "#c77dff", text: n("Karaoke", "KTV", "カラオケ", "노래방", "Karaoke") },
    { kind: "neon", bilingual: true, x: 1500, y: -150, z: 70, color: "#ffd166", text: n("Fried chicken", "炸鸡", "フライドチキン", "치킨", "Pollo frito") },
    { kind: "board", bilingual: true, x: 1093, y: -512, z: 50, text: n("Spicy rice cakes", "辣炒年糕", "トッポッキ", "떡볶이", "Tteokbokki (picante)") },
    { kind: "board", bilingual: true, x: 1457, y: -512, z: 50, text: n("Sweet pancakes", "糖饼", "ホットク", "호떡", "Tortitas dulces") },
  ],
};
