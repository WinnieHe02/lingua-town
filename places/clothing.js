// The Clothing Store
//
// Place checklist
// 1. Communication unique to this place: Sizes, colours, trying things on, store policy, haggling within limits; buying real wearable items.
// 2. Real-life need or interest hook: Real-life need plus a motivation hook (dressing your avatar).
// 3. Multiplayer hook: Players show off and compare outfits; co-op tasks.
// 4. IP-safe: Yes: fictional store, generic clothes only.
//
// Format: see places/README.md.
import { n } from "./_kit.js";
import { SHOP_ITEMS } from "../shared/items.js";

const p = n;

export default {
  id: "clothing",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "a small clothing shop in Los Angeles, USA", culture: "American shop customs: you browse on your own, try things on in the fitting room, sizes S / M / L, sales tax is added at the till, returns with a receipt within 30 days", menuLang: "en" },
  name: n("Clothing Store", "服装店", "洋服屋", "옷가게", "Tienda de ropa"),
  groups: ["shop"],
  building: {
    x: 1860,
    y: 90,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "south",
    floor: "#e8e6f7",
    wall: "#5c5a9e",
    accent: "#9b97d9",
    sign: "👕",
  },
  interior: { art: "clothing", floor: "tiles" },
  dialogue: { art: "clothing" },
  audio: { music: "town", ambience: "indoor" },
  research: { tags: ["survival", "shopping"] },
  characters: [
    {
      id: "clerk",
      order: 2,
      x: 2050,
      y: 175,
      color: "#6d597a",
      hat: "#ffd6e0",
      name: n("Shop Clerk", "店员", "販売員", "점원", "Dependienta"),
      voice: { gender: "f", pitch: 1.1, rate: 1.05 },
      look: {
        look: { skin: "fair", hair: "long", hairColor: "chestnut" },
        outfit: {
          top: { itemId: "tshirt", color: "white" },
          bottom: { itemId: "skirt", color: "navy" },
          shoes: { itemId: "rainboots", color: "red" },
        },
        hat: { id: "beret", hex: "#f4a6c0" },
      },
      persona: {
        roleShort: "shop assistant",
        displayName: n("Ava", "艾娃", "エヴァ", "에바", "Ava"),
        role: "shop assistant at the Clothing Store, a small clothing shop",
        personality: "Enthusiastic and fashion-loving, gives honest compliments and suggestions. Follows store policy but is kind about it.",
        scene: "Racks of colourful clothes, a mirror and a fitting room. You are folding T-shirts near the counter.",
        opening: "[A customer walks into the shop and looks around.]",
        openingKnown: "[{name} walks into the shop. You recognise them.]",
        reference: {
          title: n("Price list (coins)", "价目表（金币）", "価格表（コイン）", "가격표 (코인)", "Lista de precios (monedas)"),
          items: SHOP_ITEMS.map(i => ({
          label: i.name,
          price: p(...Array(5).fill(`🪙 ${i.price}`)),
          note: [Object.values(i.colors).map(c => c.en).join(" / "), i.sizes?.join(" / ")].filter(Boolean).join("; "),
        })),
        },
        freeChat: "There is no particular task: be a friendly shop assistant (help them browse, talk about styles and prices, sell them something if they want).",
        sells: true,
      },
    },
  ],
  tasks: [
    {
      id: "clothing-price",
      level: 1,
      goal: n("Ask how much the {item} costs.", "问问{item}多少钱。", "{item}がいくらか聞いてみよう。", "{item} 가격 물어보기.", "Pregunta cuánto vale: {item}."),
      hidden: "The customer wants to know the price of the {item}. The task is complete once they have asked and understood the price (e.g. they repeat it, react to it, or say thanks).",
      opening: "[A customer walks into the shop and looks around.]",
      vars: {
        item: [
          n("red baseball cap", "红色棒球帽", "赤い野球帽", "빨간색 야구모자", "la gorra de béisbol roja"),
          n("striped T-shirt", "条纹T恤", "ボーダーTシャツ", "줄무늬 티셔츠", "la camiseta de rayas"),
          n("yellow wool scarf", "黄色羊毛围巾", "黄色いウールのマフラー", "노란색 울 목도리", "la bufanda de lana amarilla"),
          n("pink sunglasses", "粉色墨镜", "ピンクのサングラス", "분홍색 선글라스", "las gafas de sol rosas"),
          n("straw sun hat", "草编遮阳帽", "麦わら帽子", "밀짚모자", "el sombrero de paja"),
        ],
      },
      complications: [
        "That item is on sale today (20% off). Tell them the original price and the sale price.",
        "The price tag is missing; you need to 'check' and then tell them.",
      ],
    },
    {
      id: "clothing-size",
      level: 2,
      goal: n("Find a striped T-shirt in size {size} and in {color}.", "找一件{size}号的{color}条纹T恤。", "{size}サイズで{color}のボーダーTシャツを探そう。", "{size} 사이즈, {color} 줄무늬 티셔츠 찾기.", "Busca una camiseta de rayas de talla {size} y de color {color}."),
      hidden: "The customer is looking for a striped T-shirt in size {size} and colour {color}. Ask clarifying questions like a real shop assistant. The task is complete once you've found (or agreed on) the right size and colour with them. (They may also decide to buy it.)",
      opening: "[A customer walks into the shop and looks around.]",
      vars: {
        size: ["S", "M", "L"],
        color: [
          n("black", "黑色", "黒", "검은색", "negro"),
          n("green", "绿色", "緑", "초록색", "verde"),
          n("white", "白色", "白", "흰색", "blanco"),
        ],
      },
      complications: [
        "That colour is out of stock in their size. Offer a different colour or to order it in (arrives in 3 days).",
        "You first bring the wrong size; let them notice and ask for the right one.",
      ],
    },
    {
      id: "clothing-return",
      level: 3,
      goal: n("Return or exchange the {item} you bought last week: {reason}.", "退换上周买的{item}，原因是：{reason}。", "先週買った{item}を返品か交換しよう。理由：{reason}。", "지난주에 산 {item} 환불하거나 교환하기. 이유: {reason}.", "Devuelve o cambia {item} que compraste la semana pasada: {reason}."),
      hidden: "The customer bought a {item} here last week and wants to return or exchange it because: {reason}. Shop policy: exchanges within 30 days; refunds only with the receipt. Ask the usual questions (receipt? what's wrong? refund or exchange?). The task is complete once the return or exchange is agreed.",
      opening: "[A customer walks into the shop holding a shopping bag.]",
      vars: {
        item: [
          n("sweater", "毛衣", "セーター", "스웨터", "el jersey"),
          n("pair of jeans", "牛仔裤", "ジーンズ", "청바지", "los vaqueros"),
          n("jacket", "夹克", "ジャケット", "재킷", "la chaqueta"),
        ],
        reason: [
          n("it's too small", "太小了", "小さすぎる", "너무 작아요", "la talla es demasiado pequeña"),
          n("there's a hole in it", "上面有个洞", "穴があいている", "구멍이 났어요", "tiene un agujero"),
          n("the colour faded after one wash", "洗了一次就褪色了", "一回洗ったら色あせた", "한 번 빨았더니 색이 바랬어요", "el color se ha desteñido tras un lavado"),
        ],
      },
      complications: [
        "They don't have the receipt. You can only offer an exchange or store credit, not cash; be polite but firm.",
        "The item they want to exchange it for is sold out; offer alternatives.",
      ],
    },
  ],
  items: [],
  expressions: [
    {
      id: "ja-rejibukuro",
      lang: "ja",
      places: ["clothing", "market", "cafe"],
      text: "袋はご利用ですか",
      match: ["袋はご利用", "レジ袋", "袋はご入用"],
      register: "service",
      minLevel: 2,
      reviewed: false,
      meaning: n("do you need a bag?", "需要袋子吗？", "", "봉투 필요하세요?", "¿necesita bolsa?"),
      note: n("Bags cost a few cents here in California (and a few yen in Japan), so shops always ask.", "在加州袋子要另收几美分（在日本是几日元），所以店员都会问一句。", "", "여기 캘리포니아에서는 봉투가 몇 센트예요 (일본에서는 몇 엔). 그래서 가게에서 항상 물어봐요.", "Aquí en California la bolsa cuesta unos centavos (y en Japón unos yenes), así que siempre lo preguntan."),
    },
    {
      id: "ja-shichaku",
      lang: "ja",
      text: "ご試着",
      match: ["ご試着", "試着"],
      register: "polite",
      minLevel: 2,
      reviewed: false,
      meaning: n("trying on (clothes)", "试穿", "", "입어 보기", "probarse (ropa)"),
      note: n("\"ご試着されますか？\" = would you like to try it on? Take your shoes off in the fitting room.", "“ご試着されますか？”= 要试穿吗？进试衣间要脱鞋。", "", "\"ご試着されますか？\" = 입어 보시겠어요? 탈의실에서는 신발을 벗어요.", "«ご試着されますか？» = ¿quiere probárselo? En el probador te quitas los zapatos."),
    },
    {
      id: "en-debitcredit",
      lang: "en",
      places: ["clothing", "market", "cafe", "restaurant"],
      text: "debit or credit",
      match: ["debit or credit"],
      register: "service",
      minLevel: 2,
      reviewed: false,
      meaning: n("", "借记卡还是信用卡？", "デビットですか、クレジットですか", "체크카드세요, 신용카드세요?", "¿débito o crédito?"),
      note: n("", "刷卡时常被问到；借记卡可能要输入 PIN 码。", "カードで払うときによく聞かれる。デビットは暗証番号が要ることも。", "카드 결제할 때 자주 물어봐요. 체크카드는 PIN을 누를 수도 있어요.", "Te lo preguntan al pagar con tarjeta; con débito a veces piden el PIN."),
    },
  ],
  cultureTips: [],
  signs: [
    {
      kind: "board",
      x: 1920,
      y: 386,
      z: 44,
      text: n("SALE · 20% off hoodies", "促销 · 连帽衫八折", "セール・パーカー20%オフ", "세일 · 후드티 20% 할인", "REBAJAS · sudaderas -20 %"),
    },
  ],
};
