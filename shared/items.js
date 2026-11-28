// Clothing catalogue and appearance options, shared by the server (prices, validation) and the
// browser (drawing avatars and the closet). Prices are in game coins.
// Each item goes in one slot; one item per slot can be worn.
// "free" items are basics everyone owns; the rest must be bought from the shop assistant.

export const SLOTS = ["hat", "face", "neck", "top", "bottom", "shoes"];

// Slots you can leave empty. Without a top / bottom / shoes, the avatar wears its default basics.
export const OPTIONAL_SLOTS = ["hat", "face", "neck"];

// A colour or a name in every language: c(hex, en, zh, ja, ko, es) / n(en, zh, ja, ko, es).
const c = (hex, en, zh, ja, ko, es) => ({ hex, en, zh, ja, ko, es });
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const RED = c("#e05d5d", "red", "红色", "赤", "빨간색", "rojo");
const BLUE = c("#4a7fd4", "blue", "蓝色", "青", "파란색", "azul");
const YELLOW = c("#f2c84b", "yellow", "黄色", "黄色", "노란색", "amarillo");
const BLACK = c("#3a3a48", "black", "黑色", "黒", "검은색", "negro");
const PINK = c("#f4a6c0", "pink", "粉色", "ピンク", "분홍색", "rosa");
const GREEN = c("#5fbf7a", "green", "绿色", "緑", "초록색", "verde");
const WHITE = c("#f7f7f2", "white", "白色", "白", "흰색", "blanco");
const hexed = (col, hex) => ({ ...col, hex });

export const ITEMS = [
  // ---- shop items (bought by talking to the shop assistant)
  {
    id: "cap", slot: "hat", price: 40,
    name: n("baseball cap", "棒球帽", "野球帽", "야구모자", "gorra de béisbol"),
    colors: { red: RED, blue: BLUE, yellow: YELLOW },
  },
  {
    id: "sunhat", slot: "hat", price: 55,
    name: n("straw sun hat", "草编遮阳帽", "麦わら帽子", "밀짚모자", "sombrero de paja"),
    colors: {
      natural: c("#e8cf8f", "natural", "原色", "ナチュラル", "내추럴", "natural"),
      pink: c("#f4a6c0", "pink ribbon", "粉色丝带", "ピンクのリボン付き", "분홍 리본", "con lazo rosa"),
    },
  },
  {
    id: "sunglasses", slot: "face", price: 50,
    name: n("round sunglasses", "圆框墨镜", "丸いサングラス", "동그란 선글라스", "gafas de sol redondas"),
    colors: { black: hexed(BLACK, "#2b2b38"), pink: hexed(PINK, "#e86fa0") },
  },
  {
    id: "scarf", slot: "neck", price: 35,
    name: n("wool scarf", "羊毛围巾", "ウールのマフラー", "울 목도리", "bufanda de lana"),
    colors: { yellow: YELLOW, red: hexed(RED, "#d9534f"), blue: BLUE },
  },
  {
    id: "tshirt", slot: "top", price: 60,
    name: n("striped T-shirt", "条纹T恤", "ボーダーTシャツ", "줄무늬 티셔츠", "camiseta de rayas"),
    sizes: ["S", "M", "L"],
    colors: { green: GREEN, white: WHITE, black: BLACK },
  },
  {
    id: "hoodie", slot: "top", price: 70,
    name: n("hoodie", "连帽衫", "パーカー", "후드티", "sudadera con capucha"),
    sizes: ["S", "M", "L"],
    colors: { grey: c("#a9adb8", "grey", "灰色", "グレー", "회색", "gris"), pink: PINK, green: hexed(GREEN, "#a8d672") },
  },
  {
    id: "rainboots", slot: "shoes", price: 45,
    name: n("rain boots", "雨靴", "長靴", "장화", "botas de agua"),
    colors: { yellow: YELLOW, green: hexed(GREEN, "#8cc85a"), red: RED },
  },

  // ---- earned, never sold: the First Week reward
  {
    id: "varsity", slot: "top", price: 0, special: true,
    name: n("Riverside varsity jacket", "河畔大学棒球夹克", "リバーサイド大学のスタジャン", "리버사이드 과잠", "chaqueta universitaria Riverside"),
    colors: { crimson: c("#b8323f", "crimson", "酒红色", "えんじ色", "자주색", "granate") },
  },

  // ---- free basics (everyone has them)
  {
    id: "tee", slot: "top", price: 0, free: true,
    name: n("plain T-shirt", "纯色T恤", "無地のTシャツ", "무지 티셔츠", "camiseta lisa"),
    colors: {
      white: hexed(WHITE, "#fbfaf5"), pink: hexed(PINK, "#ffc2cf"), yellow: hexed(YELLOW, "#ffe08a"),
      mint: c("#b9e8c8", "mint", "薄荷绿", "ミント", "민트색", "menta"),
      sky: c("#b6dcf5", "sky blue", "天蓝色", "水色", "하늘색", "celeste"),
      lilac: c("#d9c6f2", "lilac", "淡紫色", "ライラック", "연보라색", "lila"),
    },
  },
  {
    id: "shorts", slot: "bottom", price: 0, free: true,
    name: n("shorts", "短裤", "短パン", "반바지", "pantalón corto"),
    colors: {
      denim: c("#6f8fc4", "denim", "牛仔蓝", "デニム", "데님", "vaquero"),
      khaki: c("#d8bf8c", "khaki", "卡其色", "カーキ", "카키색", "caqui"),
      black: hexed(BLACK, "#4a4652"),
    },
  },
  {
    id: "trousers", slot: "bottom", price: 0, free: true,
    name: n("trousers", "长裤", "長ズボン", "긴바지", "pantalón largo"),
    colors: {
      denim: c("#6f8fc4", "denim", "牛仔蓝", "デニム", "데님", "vaquero"),
      beige: c("#e6d3b3", "beige", "米色", "ベージュ", "베이지색", "beige"),
      black: hexed(BLACK, "#4a4652"),
    },
  },
  {
    id: "skirt", slot: "bottom", price: 0, free: true,
    name: n("skirt", "裙子", "スカート", "치마", "falda"),
    colors: {
      pink: hexed(PINK, "#f7a8bf"),
      navy: c("#4b5d8f", "navy", "藏青色", "紺", "남색", "azul marino"),
      yellow: hexed(YELLOW, "#f6d36b"),
    },
  },
  {
    id: "sneakers", slot: "shoes", price: 0, free: true,
    name: n("sneakers", "运动鞋", "スニーカー", "운동화", "zapatillas"),
    colors: { white: hexed(WHITE, "#ffffff"), red: hexed(RED, "#e86a6a"), black: hexed(BLACK, "#4a4652") },
  },
];

/** "red baseball cap" in a language, with that language's word order. */
export function itemLabel(item, colorId, lang) {
  const col = item.colors[colorId]?.[lang] ?? "", name = item.name[lang] ?? item.name.en;
  switch (lang) {
    case "zh": return `${col}${name}`;
    case "ja": return `${col}の${name}`;
    case "es": return col.startsWith("con ") ? `${name} ${col}` : `${name} de color ${col}`;
    default: return `${col} ${name}`;
  }
}

export const itemById = id => ITEMS.find(i => i.id === id);
/** What the shop assistant can sell. */
export const SHOP_ITEMS = ITEMS.filter(i => !i.free && !i.special);

// What an avatar wears in a slot that's empty.
export const DEFAULT_WEAR = {
  top: { itemId: "tee", color: "white" },
  bottom: { itemId: "shorts", color: "denim" },
  shoes: { itemId: "sneakers", color: "white" },
};

// Bargaining: how far below the list price the clerk may go, by the player's level.
export const MAX_DISCOUNT = { 1: 0, 2: 0.1, 3: 0.2 };

export const minPrice = (item, level) => Math.ceil(item.price * (1 - (MAX_DISCOUNT[level] ?? 0)));

// ---------------------------------------------------------------- appearance (free to change)
export const SKINS = {
  fair: "#ffe8d6", light: "#fcd9bd", warm: "#efbf98", tan: "#d69c70", brown: "#a86d48", deep: "#7a4b32",
};
export const HAIR_COLORS = {
  black: "#3a3034", brown: "#7a4a2e", chestnut: "#b5683a", blonde: "#ecc679", pink: "#f3a5bd", blue: "#7f9be0",
};
export const HAIRS = ["short", "bob", "long", "bun", "spiky", "twintails"];

/** A stable, varied starting look derived from the player's id. */
export function defaultLook(seed = "") {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = list => list[(h = (h * 1103515245 + 12345) >>> 0) % list.length];
  return {
    skin: pick(Object.keys(SKINS).slice(0, 5)),
    hair: pick(HAIRS),
    hairColor: pick(["black", "brown", "chestnut", "blonde"]),
  };
}

/** Only known options; anything else falls back to the default look. */
export function cleanLook(look, seed) {
  const base = defaultLook(seed);
  return {
    skin: SKINS[look?.skin] ? look.skin : base.skin,
    hair: HAIRS.includes(look?.hair) ? look.hair : base.hair,
    hairColor: HAIR_COLORS[look?.hairColor] ? look.hairColor : base.hairColor,
  };
}
