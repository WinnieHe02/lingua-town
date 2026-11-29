// Little Tokyo: the streets of the second district, a Japanese diaspora neighbourhood (like LA's
// Little Tokyo). There's no gate: you arrive by subway (places/ltstation.js).
//
// Place checklist
// 1. Communication unique to this place: Japanese-and-English signage to read, and characters who
//    code-switch (a few Japanese words in your target language), or, for learners of Japanese, a
//    full immersion zone where everything is in Japanese.
// 2. Real-life need or interest hook: interest hook (ramen, anime goods) with real-life reading
//    practice (signs, menus, a meal-ticket machine).
// 3. Multiplayer hook: ride over together; the anime store's badge trading (Milestone 4).
// 4. IP-safe: every shop, sign, series and the music are fictional / original (the music is
//    synthesized by scripts/make-audio.mjs, CC0). No real brands, anime, characters or logos.
//
// Format: see places/README.md. The district itself (area, language rules) is in places/_districts.js.
import { n } from "./_kit.js";
import { DISTRICTS } from "./_districts.js";

import {
  LT_STREET, LT_ARCH, NORTH_SHOPS, SOUTH_SHOPS, VENDING_LOT, IZAKAYA_LOT, SHRINE, BIKES, BENCH, POTS,
  LANTERN_STRINGS, CHERRY_TREES, NORTH_FRONT, SOUTH_FRONT,
} from "../shared/littletokyo.js";

const A = DISTRICTS.littletokyo.area;
// Sakura Street: a Japanese shopping street (商店街) from the station (west) to Sakura Shrine (east).
// The whole layout (every lot, prop and machine) is in shared/littletokyo.js.
export const SAKURA_ST = LT_STREET;
const n2 = (x, y, w, h) => ({ x, y, w, h });
const V = VENDING_LOT;
const vendingColors = ["#f5f5f5", "#3d6bb3", "#e05d5d"];

export default {
  id: "littletokyo",
  district: "littletokyo",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Little Tokyo, the historic Japanese-American neighbourhood of Los Angeles, USA", culture: "a Japanese-American shopping street (商店街): Japanese and English signs, Japanese shops and food", menuLang: "ja" },
  name: DISTRICTS.littletokyo.name,
  groups: ["!all"],
  area: A,
  building: null,
  interior: null,
  dialogue: { art: "street", counter: false },
  audio: { music: "littletokyo", ambience: "street", outdoor: true },
  research: { tags: ["interest", "district"] },
  // drawn by public/js/isoTown.js (drawDistrict → paved, no cars)
  streets: { main: SAKURA_ST, paved: true },
  // places on the town map that aren't places of their own (scenery: no tasks)
  landmarks: [
    { id: "izakaya", name: n("Izakaya Tanuki", "狸猫居酒屋", "居酒屋 たぬき", "이자카야 타누키", "Izakaya Tanuki"), rect: IZAKAYA_LOT },
    { id: "shrine", name: n("Sakura Shrine", "樱花神社", "さくら神社", "사쿠라 신사", "Santuario Sakura"), rect: SHRINE.grounds },
    { id: "vending", name: n("Vending machines", "自动售货机", "自動販売機", "자판기", "Máquinas expendedoras"), rect: n2(V.x, V.y, V.n * (V.w + V.gap) - V.gap, V.h) },
    { id: "sakurast", kind: "street", name: n("Sakura Street", "樱花街", "さくら通り", "사쿠라 거리", "Calle Sakura"), rect: SAKURA_ST },
  ],
  // Layout (checked by scripts/check-layout.mjs and check-paths.mjs): see shared/littletokyo.js.
  props: [
    // the 商店街 arch over the street, just past the station
    { art: "shoutengaiArch", ...LT_ARCH, solid: false },
    // north side: scenery shops facing the street (noren at the door)
    ...NORTH_SHOPS.map(s => ({ art: "shopfront", x: s.x, y: s.y, w: s.w, h: s.h, wall: s.wall, roof: s.roof, noren: s.noren, solid: true, group: `shop-${s.x}-n` })),
    // south side: low shops seen from behind, awnings over the street
    ...SOUTH_SHOPS.map(s => ({ art: "backShop", x: s.x, y: s.y, w: s.w, h: s.h, wall: s.wall, roof: s.roof, awning: s.awning, solid: true, group: `shop-${s.x}-s` })),
    // the vending machines in a recess on the north side (cold drinks blue, hot ones red)
    ...vendingColors.map((color, i) => ({ art: "vending", x: V.x + i * (V.w + V.gap), y: V.y, w: V.w, h: V.h, color, solid: true, group: "vending" })),
    // Izakaya Tanuki (opens in the evening): dark wood, a dark noren and red lanterns
    { art: "shopfront", ...IZAKAYA_LOT, wall: "#5a4632", roof: "#2b2238", noren: "#1d1b2e", solid: true, group: "izakaya" },
    { art: "lanterns", x: IZAKAYA_LOT.x + 8, y: NORTH_FRONT + 2, w: IZAKAYA_LOT.w - 16, h: 4, z: 56, palette: "red", group: "izakaya" },
    // red lanterns strung across the street
    ...LANTERN_STRINGS.map(x => ({ art: "lanterns", x, y: LT_STREET.y - 6, w: LT_STREET.h + 12, h: 4, dir: "y", palette: "red" })),
    // parked bicycles, a bench and potted plants (never in front of a door)
    ...BIKES.map(b => ({ art: "bicycle", x: b.x, y: b.y, w: 22, h: 8, group: "bikes" })),
    { art: "bench", x: BENCH.x, y: BENCH.y, w: 60, h: 14, group: "bench" },
    ...POTS.map(p => ({ art: "pot", x: p.x, y: p.y, w: 10, h: 10 })),
    // Sakura Shrine at the east end: gravel, the torii across the end of the street, the hokora, stone lanterns
    { art: "gravel", ...SHRINE.grounds },
    { art: "torii", ...SHRINE.torii, dir: "y", group: "shrine" },
    { art: "shrine", ...SHRINE.hokora, solid: true, group: "shrine" },
    ...SHRINE.lanterns.map(l => ({ art: "stoneLantern", ...l, solid: true, group: "shrine" })),
    // cherry trees along the outer edges only; petals drifting over the street
    ...CHERRY_TREES.map(t => ({ art: "sakura", x: t.x, y: t.y, w: 16, h: 16, solid: true })),
    { art: "petals", x: LT_STREET.x, y: LT_STREET.y - 40, w: LT_STREET.w, h: LT_STREET.h + 80 },
  ],
  characters: [],
  tasks: [],
  items: [],
  expressions: [],
  cultureTips: [],
  // `bilingual`: Japanese, with the player's target language next to it (Japanese only for learners of Japanese)
  // (the arrival title card says welcome, so there's no floating banner over the street)
  signs: [
    // (Japanese only, like the lantern-lit sign of a real izakaya; tap it to read it. It opens in the evening.)
    { kind: "neon", localOnly: true, x: IZAKAYA_LOT.x + IZAKAYA_LOT.w * 0.62, y: NORTH_FRONT + 6, z: 16, color: "#ffd166", group: "izakaya", text: n("Izakaya Tanuki (opens at 5 pm)", "狸猫居酒屋（下午5点开门）", "居酒屋 たぬき", "이자카야 타누키 (오후 5시 오픈)", "Izakaya Tanuki (abre a las 17:00)") },
    { kind: "sign", bilingual: true, x: SHRINE.hokora.x, y: SHRINE.hokora.y + SHRINE.hokora.h + 30, z: 30, group: "shrine", text: n("Sakura Shrine", "樱花神社", "さくら神社", "사쿠라 신사", "Santuario Sakura") },
    // the scenery shops' names on little standing boards in front, in Japanese only (tap one to read it)
    ...NORTH_SHOPS.map(s => ({ kind: "board", localOnly: true, x: s.x + s.w * 0.68, y: NORTH_FRONT + 6, z: 14, group: `shop-${s.x}-n`, text: s.name })),
    ...SOUTH_SHOPS.map(s => ({ kind: "board", localOnly: true, x: s.x + s.w * 0.6, y: SOUTH_FRONT, z: 18, lift: 130, group: `shop-${s.x}-s`, text: s.name })),
  ],
};
