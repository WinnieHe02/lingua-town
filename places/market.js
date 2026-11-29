// Evening street market (Town Square)
//
// Place checklist
// 1. Communication unique to this place: Calling out to a stall, snacks from around the world, chatting about where things come from.
// 2. Real-life need or interest hook: Interest / motivation hook (an event that only opens when the town has been busy).
// 3. Multiplayer hook: The whole town unlocks it together; players queue at the stall at the same time.
// 4. IP-safe: Yes: generic snacks, no brands.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "market",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "the evening street market on Main Street in Los Angeles, USA", culture: "an LA night market: stalls with snacks from around the world, you order at each stall, pay as you go, cash or card", menuLang: "en" },
  name: n("Evening street market", "傍晚街头市集", "夕方の屋台市", "저녁 야시장", "Mercadillo nocturno"),
  event: "market",
  groups: ["shop"],
  building: null,
  interior: null,
  dialogue: { art: "market", outdoor: true },
  audio: { music: "market", ambience: "market", outdoor: true },
  handover: { kind: "food" },
  research: { tags: ["interest", "food", "event"] },
  characters: [
    {
      id: "vendor",
      order: 8,
      x: 1560,
      y: 742,
      color: "#d1495b",
      event: "market",
      name: n("Market Vendor", "夜市摊主", "屋台の店主", "야시장 상인", "Vendedora del mercadillo"),
      voice: { gender: "f", pitch: 1.12, rate: 1.1 },
      look: {
        look: { skin: "tan", hair: "twintails", hairColor: "brown" },
        outfit: { top: { itemId: "tee", color: "yellow" }, bottom: { itemId: "skirt", color: "pink" } },
        apron: "#d1495b",
        hat: { id: "beret", hex: "#d1495b" },
      },
      persona: {
        roleShort: "street-market vendor",
        displayName: n("Rosa", "罗莎", "ローザ", "로사", "Rosa"),
        role: "vendor at the town's evening street market, which only opens on days when the whole town has been busy; your stall sells snacks from around the world",
        personality: "Cheerful, loud and generous, loves telling people where each snack comes from and asking where they're from. Calls out to passers-by.",
        scene: "It's early evening on Main Street. Lanterns hang over the stalls, there's music, and your stall smells of sugar and fried dough. Customers queue at your counter.",
        opening: "[Someone walks up to your market stall.]",
        openingKnown: "[{name} walks up to your market stall. You recognise them.]",
        reference: {
          title: n("Market snacks", "夜市小吃", "屋台メニュー", "야시장 간식", "Puestos del mercadillo"),
          items: [
            {
              label: n("Bubble milk tea", "珍珠奶茶", "タピオカミルクティー", "버블티", "Té con perlas"),
              price: n("$5", "15元", "¥550", "4,500원", "4 €"),
              note: "from Taiwan; less sugar or less ice on request",
            },
            {
              label: n("Tanghulu (candied fruit skewer)", "糖葫芦", "タンフールー（フルーツ飴）", "탕후루", "Tanghulu (brocheta de fruta caramelizada)"),
              price: n("$4", "10元", "¥400", "4,000원", "3 €"),
              note: "from Beijing; strawberry or hawthorn",
            },
            {
              label: n("Takoyaki (6)", "章鱼小丸子（6个）", "たこ焼き（6個）", "다코야키 (6개)", "Takoyaki (6)"),
              price: n("$6", "18元", "¥500", "5,000원", "5 €"),
              note: "from Osaka; with sauce and bonito flakes",
            },
            {
              label: n("Churros", "吉事果", "チュロス", "츄로스", "Churros"),
              price: n("$4", "12元", "¥400", "3,500원", "3 €"),
              note: "from Spain; with chocolate dip",
            },
          ],
        },
        freeChat: "There is no particular task: be a lively street-market vendor (recommend snacks, say where they come from, ask where they're from, take their order and hand it over).",
      },
    },
  ],
  tasks: [],
  items: [
    {
      id: "bubble_tea",
      effect: "sweet",
      art: { kind: "boba" },
      name: n("Bubble milk tea", "珍珠奶茶", "タピオカミルクティー", "버블티", "Té con perlas"),
    },
    {
      id: "tanghulu",
      effect: "sparkle",
      art: { kind: "skewer", ball: "#e0303f", glaze: true },
      name: n("Tanghulu", "糖葫芦", "タンフールー", "탕후루", "Tanghulu"),
    },
    {
      id: "takoyaki",
      effect: "full",
      art: { kind: "skewer", ball: "#c98a4b", sauce: true },
      name: n("Takoyaki", "章鱼小丸子", "たこ焼き", "다코야키", "Takoyaki"),
    },
    {
      id: "churros",
      effect: "sweet",
      art: { kind: "churro" },
      name: n("Churros with chocolate", "吉事果配巧克力酱", "チョコ付きチュロス", "초코 츄로스", "Churros con chocolate"),
    },
  ],
  expressions: [],
  cultureTips: [],
  signs: [],
};
