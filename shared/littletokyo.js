// Little Tokyo's layout in one place: a Japanese shopping street (商店街), Sakura Street, running west to
// east from the subway station to Sakura Shrine. Every Little Tokyo place, prop and machine takes its
// position from here (places/littletokyo.js, ltstation.js, ramen.js, animestore.js, wagashi.js,
// shared/ramen.js, shared/gacha.js, shared/subway.js, public/js/wander.js), so the street can be
// re-arranged in this file alone. Checked by scripts/check-layout.mjs and scripts/check-paths.mjs.
//
// Map units; walking speed is about 230 units a second along the street, so the ~2,200 units from the
// station exit to the torii take about 10 seconds.
//
//   north side (y -660 … -490): shops that face the street (and the camera), doors on the street
//   Sakura Street (y -480 … -380): the street itself, lanterns strung across it
//   south side (y -370 … -280): low shops seen from behind, awnings and signs on the street side
//   east end (x 5690 …): the torii and a small open space in front of the shrine
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const LT_AREA = { x: 3280, y: -780, w: 2740, h: 680 };
export const LT_STREET = { x: 3300, y: -480, w: 2390, h: 100 };
// paved ground (grass everywhere else): the street with a strip on each side, the station forecourt, the shrine grounds
export const LT_PAVED = [
  { x: 3290, y: -600, w: 330, h: 240 },
  { x: 3290, y: -500, w: 2420, h: 140 },
  { x: 5690, y: -620, w: 250, h: 360 },
];
export const NORTH_FRONT = -490;   // the north shops' street-side walls
export const SOUTH_FRONT = -370;   // the south shops' street-side walls

// the subway entrance at the west end (the stairs open toward the street)
export const LT_STATION = {
  prop: { x: 3330, y: -560, w: 70, h: 40 },
  entrance: { x: 3365, y: -476 }, // stand here to go down
  exit: { x: 3365, y: -436 },     // where you come up (on the street)
};
// the 商店街 arch over the street, just past the station
export const LT_ARCH = { x: 3610, y: LT_STREET.y, w: 12, h: LT_STREET.h };

// the places you can visit, north side, west to east (buildings: x, y, w, h; shopfronts: the same)
export const WAGASHI_LOT = { x: 3700, y: -590, w: 120, h: 100 };          // 和菓子 月見堂 (Mrs. Mori at the door)
export const RAMEN_LOT = { x: 4100, y: -660, w: 220, h: 170, door: 50 };  // らーめん 星丸 (its ticket machine outside)
export const VENDING_LOT = { x: 4340, y: -506, w: 26, h: 16, gap: 5, n: 3 }; // three vending machines in a recess
export const ANIME_LOT = { x: 4470, y: -660, w: 230, h: 170, door: 50 };  // くもまるホビー (gacha machines outside)
export const IZAKAYA_LOT = { x: 4850, y: -590, w: 140, h: 100 };          // 居酒屋 たぬき (scenery, opens at 5 pm)

// the shrine at the east end: a gravel forecourt, the torii at the end of the street, the hokora behind
export const SHRINE = {
  grounds: { x: 5690, y: -600, w: 230, h: 320 },
  torii: { x: 5700, y: -488, w: 116, h: 12 }, // across the end of the street (drawn with dir "y": `w` runs along y)
  hokora: { x: 5820, y: -460, w: 40, h: 34 },
  lanterns: [{ x: 5770, y: -500, w: 14, h: 14 }, { x: 5770, y: -372, w: 14, h: 14 }],
};

// scenery shops (no door, no tasks): Japanese signs only (tap one to read it)
const shop = (x, ja, name, look) => ({ x, ja, name, ...look });
export const NORTH_SHOPS = [
  shop(3835, "八百屋", n("Greengrocer", "蔬果店", "八百屋", "채소 가게", "Frutería"), { wall: "#f1e4c8", roof: "#5a7a3a", noren: "#5fa865" }),
  shop(3950, "薬局", n("Pharmacy", "药店", "薬局", "약국", "Farmacia"), { wall: "#eef3f8", roof: "#2f5d8a", noren: "#5b8fc2" }),
  shop(4720, "喫茶店", n("Coffee shop", "咖啡馆", "喫茶店", "다방", "Cafetería"), { wall: "#e8d6c0", roof: "#6b4a3a", noren: "#8a5a3a" }),
  shop(5010, "せんべい", n("Rice crackers", "米饼店", "せんべい", "센베이", "Galletas de arroz"), { wall: "#f3e6cf", roof: "#7a3a2a", noren: "#c0392b" }),
  shop(5140, "古本", n("Second-hand books", "旧书店", "古本", "헌책방", "Libros de segunda mano"), { wall: "#e2d6c2", roof: "#3a3048", noren: "#5a4a6a" }),
  shop(5270, "手ぬぐい", n("Tenugui cloths", "日式手巾店", "手ぬぐい", "데누구이", "Pañuelos tenugui"), { wall: "#f4ecd8", roof: "#2b4a7a", noren: "#3d6bb3" }),
  shop(5400, "お茶", n("Tea shop", "茶叶店", "お茶", "찻집", "Tienda de té"), { wall: "#f4ecd8", roof: "#4a6a3a", noren: "#7fa35b" }),
].map(s => ({ ...s, y: -590, w: 110, h: 100 }));

export const SOUTH_SHOPS = [
  shop(3710, "ランドリー", n("Coin laundry", "自助洗衣店", "ランドリー", "코인 빨래방", "Lavandería"), { wall: "#e6f1fb", roof: "#5b8fc2", awning: ["#5b8fc2", "#ffffff"] }),
  shop(3850, "たい焼き", n("Taiyaki stand", "鲷鱼烧", "たい焼き", "붕어빵", "Taiyaki"), { wall: "#f3e6cf", roof: "#a8673a", awning: ["#c0392b", "#fff6e0"] }),
  // (3990–4270: the bicycles)
  shop(4270, "花屋", n("Florist", "花店", "花屋", "꽃집", "Floristería"), { wall: "#fbe9ef", roof: "#c0587e", awning: ["#ed93b1", "#ffffff"] }),
  shop(4410, "時計", n("Watch shop", "钟表店", "時計店", "시계점", "Relojería"), { wall: "#e8e4dc", roof: "#4a4a5a", awning: ["#5a5a6a", "#e8e4dc"] }),
  // (4550–4830: the bench and plants)
  shop(4830, "豆腐", n("Tofu shop", "豆腐店", "豆腐屋", "두부 가게", "Tofu"), { wall: "#fafaf5", roof: "#6a6a6a", awning: ["#3d5a99", "#ffffff"] }),
  shop(4970, "着物", n("Kimono", "和服店", "着物", "기모노", "Kimonos"), { wall: "#f4e4cc", roof: "#7a2a3a", awning: ["#a32d2d", "#f4e4cc"] }),
  shop(5110, "金物", n("Hardware", "五金店", "金物屋", "철물점", "Ferretería"), { wall: "#e2e2dc", roof: "#3a3a48", awning: ["#5f5e5a", "#e2e2dc"] }),
  shop(5250, "団子", n("Dango", "团子店", "団子", "당고", "Dango"), { wall: "#f6efe6", roof: "#7a5a3a", awning: ["#d4537e", "#ffffff"] }),
  shop(5390, "写真館", n("Photo studio", "照相馆", "写真館", "사진관", "Estudio de fotos"), { wall: "#eef3f8", roof: "#2f3a4a", awning: ["#2f3a4a", "#eef3f8"] }),
  shop(5530, "お米", n("Rice shop", "米店", "米屋", "쌀가게", "Arrocería"), { wall: "#f3e6cf", roof: "#8a6a3a", awning: ["#f2c84b", "#ffffff"] }),
].map(s => ({ ...s, y: SOUTH_FRONT, w: 120, h: 90 }));

// on the street (never in front of a door or across the walkway)
export const BIKES = [{ x: 4040, y: -360 }, { x: 4070, y: -360 }, { x: 4100, y: -360 }, { x: 4130, y: -360 }];
export const BENCH = { x: 4640, y: -352 };
export const POTS = [{ x: 4610, y: -362 }, { x: 4710, y: -362 }, { x: 3600, y: -484 }, { x: 4335, y: -484 }, { x: 4463, y: -484 }, { x: 4995, y: -484 }];
export const LANTERN_STRINGS = [3830, 4790, 5250, 5620];   // red lanterns across the street (x)
// cherry trees only along the outer edges: behind both rows and round the shrine
export const CHERRY_TREES = [
  ...[3420, 3560, 3780, 3940, 4790, 4950, 5110, 5300, 5480, 5640].map(x => ({ x, y: -700 })), // (none behind the two big shops: their names are on the back wall)
  ...[3360, 3500, 3640, 3800, 3960, 4300, 4480, 4840, 5020, 5200, 5380, 5560].map(x => ({ x, y: -150 })),
  { x: 5990, y: -600 }, { x: 5990, y: -470 }, { x: 5960, y: -200 },
];
