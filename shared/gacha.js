// Kumomaru Hobby's gacha machines (ガチャガチャ) and the rules for them and for the Ichiban Kuji box.
// Shared by the server (server/gacha.js: the pulls, the coin change, the daily limits) and the browser
// (public/js/ui/gacha.js: the machines, the odds, the animation).
//
// Responsible design: everything is paid with in-game coins only, never real money. The machines take
// only "100-yen coins" (a separate in-game coin type, like real ones), which the clerk changes for you
// (両替: a beginner language task). Every machine shows the odds of every item, and each player has a
// daily limit (10 gacha pulls and 10 Ichiban Kuji draws a day). Duplicates can be traded (譲/求).
// All themes and items are fictional / generic: no real brands, characters or logos.

import { ANIME_LOT } from "./littletokyo.js";
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const YEN100 = n("100-yen coin", "100日元硬币", "100円玉", "100엔 동전", "moneda de 100 yenes");
export const EXCHANGE_RATE = 1;        // 1 in-game coin → one 100-yen coin
export const EXCHANGE_MAX = 10;        // at most this many in one go
export const GACHA_DAILY = 10;         // gacha pulls per player per day (all machines together)
export const KUJI_DAILY = 10;          // Ichiban Kuji draws per player per day
export const GACHA_REACH = 70;
// The three machines stand in a row OUTSIDE Kumomaru Hobby, on Sakura Street left of its door, where
// everyone walking by sees them (shared/littletokyo.js → ANIME_LOT; drawn as a prop in places/animestore.js).
const doorX0 = ANIME_LOT.x + (ANIME_LOT.w - ANIME_LOT.door) / 2;
export const GACHA_BOX = { x: doorX0 - 74, y: ANIME_LOT.y + ANIME_LOT.h + 28, w: 74, h: 14 };
/** Where you stand to use them (in front, on the street). */
export const GACHA_AT = { x: GACHA_BOX.x + GACHA_BOX.w / 2, y: GACHA_BOX.y + GACHA_BOX.h + 16 };
export const nearGacha = (x, y) => y > GACHA_BOX.y && Math.hypot(x - GACHA_AT.x, y - GACHA_AT.y) < GACHA_REACH;

// `odds` in percent (each machine's add up to 100); `rare`: the hard one to get.
export const MACHINES = [
  {
    id: "ramen", price: 2, color: "#e05d5d", icon: "🍜",
    name: n("Tiny ramen bowls", "迷你拉面碗", "ミニらーめんどんぶり", "미니 라멘 그릇", "Cuenquitos de ramen"),
    items: [
      { id: "gc-ramen-shoyu", icon: "🍜", color: "#a8683a", odds: 22, name: n("Shoyu bowl", "酱油拉面碗", "醤油らーめん", "쇼유 라멘 그릇", "Cuenco de shoyu") },
      { id: "gc-ramen-miso", icon: "🍜", color: "#d9862f", odds: 22, name: n("Miso bowl", "味噌拉面碗", "味噌らーめん", "미소 라멘 그릇", "Cuenco de miso") },
      { id: "gc-ramen-tonkotsu", icon: "🍜", color: "#e8d9b8", odds: 22, name: n("Tonkotsu bowl", "豚骨拉面碗", "とんこつらーめん", "돈코츠 라멘 그릇", "Cuenco de tonkotsu") },
      { id: "gc-ramen-gyoza", icon: "🥟", color: "#f6deb1", odds: 22, name: n("Gyoza plate", "煎饺盘", "餃子", "교자 접시", "Plato de gyoza") },
      { id: "gc-ramen-gold", icon: "🍜", color: "#f2c84b", odds: 12, rare: true, name: n("Golden bowl (rare)", "金色拉面碗（稀有）", "金のどんぶり（レア）", "황금 그릇 (레어)", "Cuenco dorado (raro)") },
    ],
  },
  {
    id: "lfp", price: 3, color: "#f08a3e", icon: "🦊",
    name: n("Lantern Fox Patrol mini figures", "灯笼狐迷你手办", "ちょうパト ミニフィギュア", "초롱 여우 미니 피규어", "Minifiguras de la Patrulla"),
    items: [
      { id: "gc-lfp-akari", icon: "🦊", color: "#f08a3e", odds: 20, name: n("Akari mini figure", "阿灯迷你手办", "アカリ", "아카리 미니 피규어", "Minifigura de Akari") },
      { id: "gc-lfp-mio", icon: "🏮", color: "#e05d5d", odds: 20, name: n("Mio mini figure", "美绪迷你手办", "ミオ", "미오 미니 피규어", "Minifigura de Mio") },
      { id: "gc-lfp-tsubaki", icon: "☂️", color: "#7b6cf6", odds: 20, name: n("Tsubaki mini figure", "椿迷你手办", "ツバキ", "츠바키 미니 피규어", "Minifigura de Tsubaki") },
      { id: "gc-lfp-gonta", icon: "🦝", color: "#8a6a4a", odds: 20, name: n("Gonta mini figure", "权太迷你手办", "ゴンタ", "곤타 미니 피규어", "Minifigura de Gonta") },
      { id: "gc-lfp-hotaru", icon: "✨", color: "#5fd3b3", odds: 15, name: n("Hotaru mini figure", "萤迷你手办", "ホタル", "호타루 미니 피규어", "Minifigura de Hotaru") },
      { id: "gc-lfp-glow", icon: "🌟", color: "#f2c84b", odds: 5, rare: true, name: n("Glowing Akari (secret)", "发光阿灯（隐藏款）", "光るアカリ（シークレット）", "빛나는 아카리 (시크릿)", "Akari brillante (secreta)") },
    ],
  },
  {
    id: "cats", price: 2, color: "#7ad7f0", icon: "🐱",
    name: n("Cat keychains", "猫咪钥匙扣", "ねこキーホルダー", "고양이 키링", "Llaveros de gatos"),
    items: [
      { id: "gc-cat-tabby", icon: "🐱", color: "#d9a05b", odds: 23, name: n("Tabby cat", "虎斑猫", "トラねこ", "치즈냥", "Gato atigrado") },
      { id: "gc-cat-black", icon: "🐈‍⬛", color: "#3a3a48", odds: 23, name: n("Black cat", "黑猫", "黒ねこ", "까만 고양이", "Gato negro") },
      { id: "gc-cat-white", icon: "🐱", color: "#f7f7f2", odds: 23, name: n("White cat", "白猫", "白ねこ", "하얀 고양이", "Gato blanco") },
      { id: "gc-cat-calico", icon: "🐱", color: "#f4a6c0", odds: 23, name: n("Calico cat", "三花猫", "三毛ねこ", "삼색 고양이", "Gato calicó") },
      { id: "gc-cat-lucky", icon: "🐾", color: "#f2c84b", odds: 8, rare: true, name: n("Lucky waving cat (rare)", "招财猫（稀有）", "招きねこ（レア）", "행운의 고양이 (레어)", "Gato de la suerte (raro)") },
    ],
  },
];
export const machineById = id => MACHINES.find(m => m.id === id) || null;
export const GACHA_ITEMS = MACHINES.flatMap(m => m.items.map(i => ({ ...i, machine: m.id })));
export const gachaItemById = id => GACHA_ITEMS.find(i => i.id === id) || null;

/**
 * Today's date as the key for daily limits, in the player's own time zone when we know it (so "10 a day"
 * starts again at their midnight, not in the middle of an American afternoon), otherwise UTC.
 */
export function today(at = Date.now(), timeZone = null) {
  if (timeZone) try { return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at); } catch { /* unknown zone: UTC */ }
  return new Date(at).toISOString().slice(0, 10);
}
/** A time zone name the browser sent, if it's a real one (else null). */
export function validZone(tz) {
  if (typeof tz !== "string" || tz.length > 64) return null;
  try { new Intl.DateTimeFormat("en-CA", { timeZone: tz }); return tz; } catch { return null; }
}
