// Things characters hand over: food and drinks (which you can consume for a small fun effect),
// a few funny "wrong" orders for when something was misheard, and documents and objects from the
// post office and the apartments. Shared by the server (validation) and the browser (drawing, names).
// The AI can't draw, so it may only pick ids from this catalogue; the server checks every id.

import { PLACE_ITEMS, handoverOf } from "./places.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

// Effects when consumed. speed: walk faster for a while. The emoji floats above your head for everyone.
export const EFFECTS = {
  speed: { emoji: "⚡", ms: 30_000, speed: 1.35 },
  sweet: { emoji: "💕", ms: 8_000 },
  calm: { emoji: "🍃", ms: 8_000 },
  full: { emoji: "😋", ms: 8_000 },
  brr: { emoji: "🥶", ms: 6_000 },
  fire: { emoji: "🔥", ms: 20_000, speed: 1.5 },
  sparkle: { emoji: "✨", ms: 10_000 },
};

// art: how itemArt.js draws it. kind = mug | iced | bowl | plate | cone | teapot | glass | smoothie | doc | key | parcel | stamps | sim | card | boba | skewer | churro
// Each place's own items live in its config (places/<id>.js → items). These are the extra ones.
export const CONSUMABLES = [
  ...PLACE_ITEMS,
  // ---- funny wrong orders (any food place, for misunderstandings)
  { id: "triple_whip_cocoa", place: "wrong", effect: "sweet", art: { kind: "mug", liquid: "#6b3f2a", top: "tower" }, name: n("Hot chocolate with triple whipped cream", "三倍奶油热巧克力", "ホイップ3倍のホットチョコ", "휘핑크림 3배 핫초코", "Chocolate con triple de nata") },
  { id: "cup_of_ice", place: "wrong", effect: "brr", art: { kind: "iced", liquid: "#e6f4fb", onlyIce: true }, name: n("A cup of just ice", "一杯全是冰", "氷だけのカップ", "얼음만 든 컵", "Un vaso solo de hielo") },
  { id: "purple_smoothie", place: "wrong", effect: "sparkle", art: { kind: "smoothie", liquid: "#a066d0" }, name: n("Mystery purple smoothie", "神秘紫色奶昔", "なぞの紫スムージー", "수상한 보라색 스무디", "Batido morado misterioso") },
  { id: "extra_spicy_noodles", place: "wrong", effect: "fire", art: { kind: "bowl", food: "spicy" }, name: n("Extra-extra-spicy noodles", "超级无敌辣的面", "激辛ラーメン", "엄청 매운 국수", "Fideos superpicantes") },
  { id: "birthday_cake", place: "wrong", effect: "sparkle", art: { kind: "plate", food: "birthday" }, name: n("Birthday cake slice (with a candle)", "生日蛋糕（带蜡烛）", "バースデーケーキ（ろうそく付き）", "생일 케이크 (초 포함)", "Tarta de cumpleaños con vela") },
  { id: "hot_water", place: "wrong", effect: "calm", art: { kind: "mug", liquid: "#eaf4f8", top: "plain" }, name: n("A cup of plain hot water", "一杯白开水", "ただのお湯", "뜨거운 맹물", "Un vaso de agua caliente") },

  // ---- thank-you gifts from friends (given by the server at the end of a story)
  { id: "study_cookies", place: "gift", effect: "sweet", art: { kind: "plate", food: "cookies" }, name: n("Lin's thank-you cookies", "小林的谢礼饼干", "リンのお礼クッキー", "린의 감사 쿠키", "Galletas de agradecimiento de Lina") },
  { id: "homemade_dumplings", place: "gift", effect: "full", art: { kind: "plate", food: "dumplings" }, name: n("Homemade dumplings", "家常饺子", "手作り餃子", "집에서 만든 만두", "Empanadillas caseras") },
  { id: "roof_tomatoes", place: "gift", effect: "sparkle", art: { kind: "basket" }, name: n("Rooftop tomatoes", "屋顶种的番茄", "屋上のトマト", "옥상 토마토", "Tomates de la azotea") },
];

export const consumableById = id => CONSUMABLES.find(c => c.id === id);
export const isEdible = id => Boolean(consumableById(id)?.effect);

/** Which ids a character at this place may hand over (its menu, seasonal treats of the events that are on, and the funny wrong orders). */
export function deliverableIds(place, events = []) {
  const own = CONSUMABLES.filter(c => c.place === place && (!c.event || events.includes(c.event))).map(c => c.id);
  return handoverOf(place)?.misorders ? [...own, ...CONSUMABLES.filter(c => c.place === "wrong").map(c => c.id)] : own;
}
