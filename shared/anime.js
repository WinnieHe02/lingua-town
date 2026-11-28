// "Lantern Fox Patrol" (ちょうちん狐パトロール): Lingua Town's fictional anime, for Kumomaru Hobby in
// Little Tokyo (the billboard by the crossroads in town advertises it). Everything here is invented:
// the series, its characters, the goods and the store. No real anime, studios, characters or logos.
// Shared by the server (prompts, blind boxes, Ichiban Kuji, trades) and the browser (the goods binder).

import { GACHA_ITEMS } from "./gacha.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const SERIES = {
  title: n("Lantern Fox Patrol", "灯笼狐巡逻队", "ちょうちん狐パトロール", "초롱 여우 순찰대", "La Patrulla del Zorro Farolillo"),
  short: n("Lantern Fox", "灯笼狐", "ちょうパト", "초롱여우", "Zorro Farolillo"),
  premise: "In the sleepy riverside town of Hinoshita, the paper lanterns are going out one by one. High-schooler Mio, who can see spirits, teams up with Akari, a grumpy fox spirit whose tail glows like a lantern, to find the lost lights and the shy yokai who've been taking them. Season 2 is on air now (Mio and Akari go to the big city).",
};

// Five characters. `icon` is drawn on their goods; `color` is their colour.
export const ANIME_CHARS = [
  { id: "akari", icon: "🦊", color: "#f08a3e", name: n("Akari", "阿灯", "アカリ", "아카리", "Akari"),
    about: "the lantern fox: a proud, grumpy fox spirit whose tail glows; secretly soft-hearted; loves fried tofu" },
  { id: "mio", icon: "🏮", color: "#e05d5d", name: n("Mio", "美绪", "ミオ", "미오", "Mio"),
    about: "the heroine: a cheerful, clumsy high-school girl who can see spirits and carries Akari's paper lantern" },
  { id: "tsubaki", icon: "☂️", color: "#7b6cf6", name: n("Tsubaki", "椿", "ツバキ", "츠바키", "Tsubaki"),
    about: "the rival: a cool, quiet girl with a red paper umbrella who hunts yokai, and slowly becomes Mio's friend (fan favourite)" },
  { id: "gonta", icon: "🦝", color: "#8a6a4a", name: n("Gonta", "权太", "ゴンタ", "곤타", "Gonta"),
    about: "a clumsy tanuki who runs the town's sweet shop in human disguise; the comic relief" },
  { id: "hotaru", icon: "✨", color: "#5fd3b3", name: n("Hotaru", "萤", "ホタル", "호타루", "Hotaru"),
    about: "a tiny will-o'-wisp who only says 'pika?' and follows Akari everywhere; the mascot everyone wants on a badge" },
];
export const animeChar = id => ANIME_CHARS.find(c => c.id === id) || null;

// ---------------------------------------------------------------- goods
// 缶バッジ (can badges): two designs per character in the blind box, one secret (1 in 12), and the
// store bonus (店舗特典) that only comes with the limited artbook. Ichiban Kuji prizes: tiers A–D and
// the Last One prize (ラストワン賞) for whoever draws the last ticket in the box.
export const DESIGNS = {
  normal: n("Badge", "徽章", "缶バッジ", "캔뱃지", "Chapa"),
  chibi: n("Chibi badge", "Q版徽章", "ミニキャラ缶バッジ", "SD 캔뱃지", "Chapa chibi"),
  secret: n("Secret badge", "隐藏款徽章", "シークレット缶バッジ", "시크릿 캔뱃지", "Chapa secreta"),
  tokuten: n("Store bonus badge", "店铺特典徽章", "店舗特典缶バッジ", "매장 특전 캔뱃지", "Chapa de regalo de la tienda"),
};
export const KUJI_TIERS = {
  a: { icon: "🧸", char: "akari", name: n("A prize: Akari plush", "A赏：阿灯毛绒公仔", "A賞 アカリぬいぐるみ", "A상: 아카리 인형", "Premio A: peluche de Akari") },
  b: { icon: "🪧", char: "mio", name: n("B prize: Mio acrylic stand", "B赏：美绪亚克力立牌", "B賞 ミオ アクリルスタンド", "B상: 미오 아크릴 스탠드", "Premio B: figura de acrílico de Mio") },
  c: { icon: "🧣", char: "tsubaki", name: n("C prize: hand towel", "C赏：毛巾", "C賞 ハンドタオル", "C상: 핸드 타월", "Premio C: toalla de mano") },
  d: { icon: "🏷️", char: "hotaru", name: n("D prize: sticker", "D赏：贴纸", "D賞 ステッカー", "D상: 스티커", "Premio D: pegatina") },
  last: { icon: "🏮", char: "akari", name: n("Last One prize: glowing lantern lamp", "最终赏：发光灯笼台灯", "ラストワン賞 光るちょうちんライト", "라스트원상: 빛나는 초롱 조명", "Premio Último: lámpara farolillo") },
};
export const KUJI_BOX = { a: 1, b: 2, c: 5, d: 12 }; // a fresh box: 20 tickets

export const GOODS = [
  ...ANIME_CHARS.flatMap(c => ["normal", "chibi"].map(d => ({ id: `cb-${c.id}-${d}`, type: "badge", char: c.id, design: d }))),
  { id: "cb-akari-secret", type: "badge", char: "akari", design: "secret", secret: true },
  { id: "cb-tsubaki-tokuten", type: "badge", char: "tsubaki", design: "tokuten", tokuten: true },
  ...Object.keys(KUJI_TIERS).map(t => ({ id: `kuji-${t}`, type: "kuji", char: KUJI_TIERS[t].char, tier: t })),
  // capsules from the gacha machines (shared/gacha.js)
  ...GACHA_ITEMS.map(i => ({ id: i.id, type: "gacha", machine: i.machine, icon: i.icon, color: i.color, rare: Boolean(i.rare), gname: i.name })),
];
export const goodById = id => GOODS.find(g => g.id === id) || null;
/** The blind box: one of the 10 regular badges, or (1 in 12) the secret one. */
export const BLIND_BOX = GOODS.filter(g => g.type === "badge" && !g.secret && !g.tokuten).map(g => g.id);
export const SECRET_CHANCE = 1 / 12;

/** A good's label, e.g. "Tsubaki · Chibi badge" or "A prize: Akari plush". */
export function goodLabel(good, lang) {
  if (!good) return "";
  if (good.type === "kuji") return KUJI_TIERS[good.tier].name[lang] ?? KUJI_TIERS[good.tier].name.en;
  if (good.type === "gacha") return good.gname[lang] ?? good.gname.en;
  const c = animeChar(good.char);
  return `${c.name[lang] ?? c.name.en} · ${DESIGNS[good.design][lang] ?? DESIGNS[good.design].en}`;
}

// What everyone at the store is talking about (given to the clerk).
export const ANIME_STORY = `"${SERIES.title.en}" (${SERIES.title.ja}, fans call it ${SERIES.short.ja}) is a fictional anime. ${SERIES.premise}
Characters: ${ANIME_CHARS.map(c => `${c.name.en} (${c.name.ja}): ${c.about}`).join("; ")}.
Never quote or make up song lyrics, and never mention real anime, studios or brands.`;

// Japanese in a trade chat: kana, or kanji (for a Chinese speaker, kanji alone could be Chinese: kana needed).
export const KANA = /[ぁ-ゖァ-ヺー]/;
export const KANJI = /[一-鿿]/;
export const isJapanese = (text, native) => KANA.test(text) || (native !== "zh" && KANJI.test(text));
