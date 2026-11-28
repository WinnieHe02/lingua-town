// Hoshimaru Ramen's meal-ticket machine (食券機), shared by the server (server/ramen.js) and the
// browser (public/js/ui/ramen.js). Like a real one in a Japanese neighbourhood, the buttons are in
// Japanese (with the language you're learning underneath, unless you're learning Japanese): you buy
// a ticket for each thing, hand the tickets to the staff, and the ticket is your receipt.
import { RAMEN_LOT } from "./littletokyo.js";
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const RAMEN_PLACE = "ramen";
export const RAMEN_STAFF = "ramenchef";
export const MACHINE_REACH = 56;      // how close you stand to press its buttons
export const MAX_TICKETS = 6;         // tickets in your hand at once
export const TICKET_TTL_MS = 6 * 60 * 60 * 1000; // an unused ticket is good for the day

// `item`: what the staff hands over for this ticket (places/ramen.js → items). `bowl`: a ramen bowl
// (the staff asks how you like it). `kaedama`: a second serving of noodles for the soup you have left.
export const MENU = [
  { item: "shoyu_ramen", coins: 5, color: "#8a5230", bowl: true,
    ja: "醤油らーめん", name: n("Shoyu (soy sauce) ramen", "酱油拉面", "醤油らーめん", "쇼유(간장) 라멘", "Ramen de shoyu (soja)") },
  { item: "miso_ramen", coins: 5, color: "#d9822b", bowl: true,
    ja: "味噌らーめん", name: n("Miso ramen", "味噌拉面", "味噌らーめん", "미소 라멘", "Ramen de miso") },
  { item: "tonkotsu_ramen", coins: 6, color: "#e8d9b8", bowl: true,
    ja: "とんこつらーめん", name: n("Tonkotsu (pork bone) ramen", "豚骨拉面", "とんこつらーめん", "돈코츠 라멘", "Ramen tonkotsu (hueso de cerdo)") },
  { item: "kaedama", coins: 1, color: "#f2c84b", kaedama: true,
    ja: "替玉", name: n("Kaedama (extra noodles)", "加面", "替玉", "카에다마 (면 추가)", "Kaedama (más fideos)") },
  { item: "lt_gyoza", coins: 3, color: "#f6deb1",
    ja: "餃子", name: n("Gyoza (5)", "煎饺（5个）", "餃子", "교자 (5개)", "Gyoza (5)") },
  { item: "lt_rice", coins: 1, color: "#ffffff",
    ja: "ライス", name: n("Bowl of rice", "米饭", "ライス", "공기밥", "Arroz blanco") },
  { item: "oolong_tea", coins: 1, color: "#b5651d",
    ja: "ウーロン茶", name: n("Oolong tea", "乌龙茶", "ウーロン茶", "우롱차", "Té oolong") },
];
export const menuItem = id => MENU.find(m => m.item === id) || null;

// The machine's own words (always Japanese, like the real thing), with a translation for learners of other languages.
export const MACHINE = {
  title: n("Meal tickets", "餐券机", "食券", "식권", "Tickets de comida"),
  insert: n("Please choose", "请选择", "お選びください", "선택해 주세요", "Elija, por favor"),
  take: n("Please take your ticket", "请取走餐券", "食券をお取りください", "식권을 가져가세요", "Recoja su ticket"),
  sold: n("Not enough money", "金额不足", "金額が足りません", "금액이 부족해요", "Importe insuficiente"),
  ticket: n("Meal ticket", "餐券", "食券", "식권", "Ticket"),
  machine: n("Meal-ticket machine", "餐券机", "食券機", "식권 발매기", "Máquina de tickets"),
  inserted: n("Money inserted", "已投入金额", "投入金額", "투입 금액", "Importe introducido"),
  change: n("Change (return coins)", "找零（退币）", "おつり", "거스름돈 (반환)", "Cambio (devolver monedas)"),
  // the preferences the staff asks about (麺のかたさ・味の濃さ・油の量), for the review list and the backdrop
  prefs: n("Noodles: firm / regular / soft · Soup: strong / regular / light · Oil: more / regular / less",
    "面：硬 / 普通 / 软 · 汤：浓 / 普通 / 淡 · 油：多 / 普通 / 少",
    "麺のかたさ：かため・ふつう・やわらかめ／味の濃さ：濃いめ・ふつう・薄め／油の量：多め・ふつう・少なめ",
    "면: 단단하게 / 보통 / 부드럽게 · 국물: 진하게 / 보통 / 연하게 · 기름: 많이 / 보통 / 적게",
    "Fideos: duros / normales / blandos · Caldo: fuerte / normal / suave · Grasa: más / normal / menos"),
};

// The shop (places/ramen.js → building) and its machine, which stands OUTSIDE on the street, against
// the shop front just left of the door, so you see it before you go in (like many real shops).
// Everything below follows the shop: move the shop and the machine moves with it.
export const RAMEN_SHOP = RAMEN_LOT; // (on Sakura Street: shared/littletokyo.js)
const doorX0 = RAMEN_SHOP.x + (RAMEN_SHOP.w - RAMEN_SHOP.door) / 2;
/** The machine's footprint on the map (solid). */
export const MACHINE_BOX = { x: doorX0 - 70, y: RAMEN_SHOP.y + RAMEN_SHOP.h + 28, w: 24, h: 14 };
/** Where you stand to use it (in front of it, on the street), and whether (x, y) is within reach. */
export const MACHINE_AT = { x: MACHINE_BOX.x + MACHINE_BOX.w / 2, y: MACHINE_BOX.y + MACHINE_BOX.h + 16 };
export const nearMachine = (x, y) => y > MACHINE_BOX.y && Math.hypot(x - MACHINE_AT.x, y - MACHINE_AT.y) < MACHINE_REACH; // (never through the shop wall)
