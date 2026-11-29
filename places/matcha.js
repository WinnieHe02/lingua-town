// Matcha House
//
// Place checklist
// 1. Communication unique to this place: A Japanese-style tea shop: tea kinds, sweetness, seasonal wagashi, how matcha is whisked.
// 2. Real-life need or interest hook: Interest / motivation hook (Japanese tea culture).
// 3. Multiplayer hook: Co-op tasks; treats to give friends.
// 4. IP-safe: Yes: fictional shop.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "matcha",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Matcha House, a Japanese-style tea shop in Los Angeles, USA, run by a Japanese tea master", culture: "a Japanese tea shop in America: the menu is in English with Japanese tea names (matcha, hojicha, genmaicha), you order at the counter, a tip jar; the tea master brings some Japanese tea manners", menuLang: "en" },
  name: n("Matcha House", "抹茶屋", "抹茶処", "말차 하우스", "Casa del Matcha"),
  groups: ["food", "shop"],
  building: {
    x: 1400,
    y: 90,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "south",
    floor: "#eef0dc",
    wall: "#5f7d4a",
    accent: "#9cc27a",
    sign: "🍵",
  },
  interior: { art: "matcha", floor: "planks" },
  dialogue: { art: "matcha" },
  audio: { music: "matcha", ambience: "indoor" },
  // misorders: what a noisy, misheard first order may turn into (the funny wrong items)
  handover: { kind: "food", misorders: ["triple_whip_cocoa", "cup_of_ice", "purple_smoothie", "hot_water"] },
  research: { tags: ["interest", "food", "japan"] },
  characters: [
    {
      id: "matcha",
      order: 4,
      x: 1590,
      y: 175,
      color: "#5f7d4a",
      name: n("Tea Master", "茶师", "お茶屋さん", "차 마스터", "Maestra del té"),
      voice: { gender: "f", pitch: 1, rate: 0.92 },
      look: {
        look: { skin: "fair", hair: "bob", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "white" }, bottom: { itemId: "trousers", color: "black" } },
        apron: "#5f7d4a",
      },
      persona: {
        roleShort: "tea master",
        displayName: n("Yui", "小优", "ゆい", "유이", "Yui"),
        role: "tea master at Matcha House, a small Japanese-style tea shop",
        personality: "Calm, gentle and proud of her tea. Loves explaining the difference between teas, how matcha is whisked, and recommending the seasonal sweets.",
        scene: "You stand behind the counter at Matcha House, whisking tea in a bowl. Shelves of tea tins behind you, paper lanterns, and a glass case of colourful wagashi sweets on the counter. There is a small tatami corner with a low table.",
        opening: "[A customer walks up to the counter.]",
        openingKnown: "[{name} walks up to the counter. You recognise them.]",
        reference: {
          title: n("Menu", "菜单", "お品書き", "메뉴", "Carta"),
          items: [
            {
              label: n("Matcha latte", "抹茶拿铁", "抹茶ラテ", "말차 라테", "Latte de matcha"),
              price: n("$5.50", "32元", "¥600", "6,000원", "4,20 €"),
              note: "hot or iced; oat, soy or whole milk; sweetness: none / light / regular",
            },
            {
              label: n("Iced matcha (no milk)", "冰抹茶（不加奶）", "アイス抹茶（ミルクなし）", "아이스 말차 (우유 없음)", "Matcha con hielo (sin leche)"),
              price: n("$4.50", "26元", "¥500", "5,000원", "3,50 €"),
              note: "unsweetened unless asked; a little bitter",
            },
            {
              label: n("Hojicha latte (roasted tea)", "焙茶拿铁", "ほうじ茶ラテ", "호지차 라테", "Latte de hojicha (té tostado)"),
              price: n("$5.00", "30元", "¥550", "5,500원", "3,90 €"),
              note: "nutty and warm, very low caffeine",
            },
            {
              label: n("Genmaicha (rice tea)", "玄米茶", "玄米茶", "현미녹차", "Té genmaicha (con arroz)"),
              price: n("$3.50", "20元", "¥400", "4,000원", "2,80 €"),
              note: "a small pot of hot tea",
            },
            {
              label: n("Matcha soft-serve", "抹茶冰淇淋", "抹茶ソフト", "말차 소프트아이스크림", "Helado de matcha"),
              price: n("$4.00", "22元", "¥450", "4,500원", "3,20 €"),
              note: "cone or cup",
            },
            {
              label: n("Wagashi set (2 sweets + tea)", "和果子套餐（2个+茶）", "和菓子セット（2個とお茶）", "화과자 세트 (2개 + 차)", "Menú wagashi (2 dulces + té)"),
              price: n("$7.00", "40元", "¥800", "8,000원", "5,50 €"),
              note: "seasonal: sakura mochi, warabi mochi, sweet bean",
            },
            {
              label: n("Matcha roll cake", "抹茶蛋糕卷", "抹茶ロールケーキ", "말차 롤케이크", "Brazo de matcha"),
              price: n("$4.50", "25元", "¥480", "5,000원", "3,50 €"),
              note: "",
            },
          ],
        },
        freeChat: "There is no particular task: chat like a friendly tea master (recommend teas and sweets, explain how matcha is made, take an order if they want).",
      },
    },
  ],
  tasks: [
    {
      id: "matcha-order",
      level: 1,
      goal: n("Order a {drink} at the Matcha House.", "在抹茶屋点一份{drink}。", "抹茶処で{drink}を注文しよう。", "말차 하우스에서 {drink} 주문하기.", "Pide {drink} en la Casa del Matcha."),
      hidden: "The customer wants a {drink}. Take the order like a friendly tea master (ask hot or iced, cone or cup, milk, if it applies). The task is complete once it's clearly ordered and you've told them the price.",
      vars: {
        drink: [
          n("matcha latte", "抹茶拿铁", "抹茶ラテ", "말차 라테", "un latte de matcha"),
          n("iced matcha", "冰抹茶", "アイス抹茶", "아이스 말차", "un matcha con hielo"),
          n("hojicha latte", "焙茶拿铁", "ほうじ茶ラテ", "호지차 라테", "un latte de hojicha"),
          n("matcha soft-serve", "抹茶冰淇淋", "抹茶ソフト", "말차 소프트아이스크림", "un helado de matcha"),
        ],
      },
      complications: [
        "The soft-serve machine is being cleaned for the next 15 minutes.",
        "Today there's a little free sweet with every drink; offer them a choice of sakura mochi or warabi mochi.",
      ],
      opening: "[A customer walks up to the counter.]",
    },
    {
      id: "matcha-custom",
      level: 2,
      goal: n("Order a matcha latte with {milk}, and ask for it {sweet}.", "点一杯抹茶拿铁，要{milk}，并且{sweet}。", "抹茶ラテを{milk}で注文して、{sweet}と頼もう。", "말차 라테 주문하기: {milk}, {sweet}.", "Pide un latte de matcha con {milk} y pídelo {sweet}."),
      hidden: "The customer wants a matcha latte with {milk}, {sweet}. The task is complete once the milk and sweetness are clearly settled and you've confirmed the order.",
      vars: {
        milk: [
          n("oat milk", "燕麦奶", "オーツミルク", "귀리 우유로", "leche de avena"),
          n("soy milk", "豆奶", "豆乳", "두유로", "leche de soja"),
          n("whole milk", "全脂牛奶", "普通の牛乳", "일반 우유로", "leche entera"),
        ],
        sweet: [
          n("with no sugar", "不加糖", "砂糖なしで", "설탕 없이", "sin azúcar"),
          n("only lightly sweet", "少甜", "甘さ控えめで", "조금만 달게", "poco dulce"),
          n("extra sweet", "多加点糖", "甘めで", "아주 달게", "bien dulce"),
        ],
      },
      complications: ["You've just run out of oat milk; offer soy milk instead."],
      opening: "[A customer walks up to the counter.]",
    },
    {
      id: "matcha-culture",
      level: 3,
      goal: n("Ask the tea master how matcha and hojicha are different, then order the one she recommends for {situation}.", "问问茶师抹茶和焙茶有什么不同，然后点她推荐的、适合{situation}的那一种。", "抹茶とほうじ茶の違いを聞いて、{situation}におすすめの方を注文しよう。", "말차와 호지차의 차이를 물어보고, 차 마스터가 추천하는 걸 주문하기 (상황: {situation}).", "Pregunta en qué se diferencian el matcha y el hojicha, y pide el que te recomiende para {situation}."),
      hidden: "The customer is curious about tea. Matcha: shade-grown green tea leaves ground into powder and whisked with a bamboo whisk; bright green, rich, a little bitter, quite a lot of caffeine. Hojicha: green tea roasted until brown; nutty and toasty, very little caffeine, gentle. Recommend whichever fits their situation ({situation}). The task is complete once they've asked about the difference, understood it, and ordered your recommendation.",
      vars: {
        situation: [
          n("drinking in the evening", "晚上喝", "夜に飲むの", "저녁에 마실 때", "tomar por la noche"),
          n("a hot afternoon", "炎热的下午", "暑い午後", "더운 오후", "una tarde de calor"),
          n("someone who doesn't like bitter tastes", "不喜欢苦味的人", "苦いのが苦手な人", "쓴맛을 싫어하는 사람", "alguien a quien no le gusta lo amargo"),
        ],
      },
      complications: ["A seasonal sakura hojicha latte is available today only; mention it."],
      opening: "[A customer walks up to the counter, looking curiously at the tea tins.]",
    },
  ],
  items: [
    {
      id: "matcha_latte_hot",
      effect: "speed",
      art: { kind: "mug", liquid: "#8cc477", top: "art" },
      name: n("Hot matcha latte", "热抹茶拿铁", "ホット抹茶ラテ", "따뜻한 말차 라테", "Latte de matcha caliente"),
    },
    {
      id: "matcha_latte_iced",
      effect: "speed",
      art: { kind: "iced", liquid: "#8cc477", milk: true },
      name: n("Iced matcha latte", "冰抹茶拿铁", "アイス抹茶ラテ", "아이스 말차 라테", "Latte de matcha con hielo"),
    },
    {
      id: "iced_matcha",
      effect: "speed",
      art: { kind: "iced", liquid: "#5f9a4a" },
      name: n("Iced matcha", "冰抹茶", "アイス抹茶", "아이스 말차", "Matcha con hielo"),
    },
    {
      id: "hojicha_latte",
      effect: "calm",
      art: { kind: "mug", liquid: "#a8744c", top: "foam" },
      name: n("Hojicha latte", "焙茶拿铁", "ほうじ茶ラテ", "호지차 라테", "Latte de hojicha"),
    },
    {
      id: "genmaicha",
      effect: "calm",
      art: { kind: "teapot", color: "#7fa35b" },
      name: n("Genmaicha", "玄米茶", "玄米茶", "현미녹차", "Té genmaicha"),
    },
    {
      id: "matcha_softserve",
      effect: "sweet",
      art: { kind: "cone", cream: "#a8d672" },
      name: n("Matcha soft-serve", "抹茶冰淇淋", "抹茶ソフト", "말차 소프트아이스크림", "Helado de matcha"),
    },
    {
      id: "wagashi_set",
      effect: "sweet",
      art: { kind: "plate", food: "wagashi" },
      name: n("Wagashi set", "和果子套餐", "和菓子セット", "화과자 세트", "Menú wagashi"),
    },
    {
      id: "matcha_roll",
      effect: "sweet",
      art: { kind: "plate", food: "roll" },
      name: n("Matcha roll cake", "抹茶蛋糕卷", "抹茶ロールケーキ", "말차 롤케이크", "Brazo de matcha"),
    },
    {
      id: "sakura_mochi",
      effect: "sweet",
      art: { kind: "plate", food: "sakura" },
      name: n("Sakura mochi", "樱花麻糬", "桜もち", "벚꽃 모찌", "Mochi de sakura"),
    },
    {
      id: "warabi_mochi",
      effect: "sweet",
      art: { kind: "plate", food: "warabi" },
      name: n("Warabi mochi", "蕨饼", "わらび餅", "와라비 모찌", "Mochi warabi"),
    },
  ],
  expressions: [],
  cultureTips: [],
  signs: [
    {
      kind: "board",
      x: 1520,
      y: 386,
      z: 34,
      text: n("New: hojicha latte", "新品：焙茶拿铁", "新発売：ほうじ茶ラテ", "신메뉴: 호지차 라테", "Nuevo: latte de hojicha"),
    },
  ],
};
