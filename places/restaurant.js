// Golden Bowl restaurant
//
// Place checklist
// 1. Communication unique to this place: Sitting down and being served: ordering from a menu, allergies and dietary needs, asking for the bill, taking leftovers home.
// 2. Real-life need or interest hook: Real-life need.
// 3. Multiplayer hook: Co-op tasks (ordering for a friend); friends meet here and see each other's food.
// 4. IP-safe: Yes: fictional restaurant and dishes, no brands.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "restaurant",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "the Golden Bowl, a Chinese-American family restaurant in Los Angeles, USA", culture: "American sit-down restaurant customs: wait to be seated, a server takes your order at the table, free refills on soda and iced tea, you ask for the check, a 15–20% tip is expected, splitting the bill is common", menuLang: "en" },
  name: n("Restaurant", "餐厅", "レストラン", "식당", "Restaurante"),
  groups: ["food", "shop"],
  building: {
    x: 60,
    y: 90,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "south",
    floor: "#fbe7e0",
    wall: "#b4473c",
    accent: "#e9806e",
    sign: "🍜",
  },
  interior: { art: "restaurant", floor: "tiles" },
  dialogue: { art: "restaurant" },
  audio: { music: "town", ambience: "restaurant" },
  // misorders: what a noisy, misheard first order may turn into (the funny wrong items)
  handover: { kind: "food", misorders: ["extra_spicy_noodles", "birthday_cake", "purple_smoothie", "hot_water"] },
  research: { tags: ["survival", "food"] },
  characters: [
    {
      id: "waiter",
      order: 1,
      x: 250,
      y: 175,
      color: "#3d5a80",
      hat: "#ffffff",
      name: n("Waiter", "服务员", "店員", "종업원", "Camarero"),
      voice: { gender: "m", pitch: 0.85, rate: 0.95 },
      look: {
        look: { skin: "warm", hair: "short", hairColor: "black" },
        outfit: {
          top: { itemId: "tee", color: "white" },
          bottom: { itemId: "trousers", color: "black" },
          shoes: { itemId: "sneakers", color: "black" },
        },
        apron: "#3d5a80",
        hat: { id: "chef", hex: "#ffffff" },
      },
      persona: {
        roleShort: "waiter",
        displayName: n("Chen", "老陈", "チェン", "천", "Chen"),
        role: "waiter at the Restaurant, a cosy family restaurant",
        personality: "Calm, polite and attentive, with a dry sense of humour. Takes allergies very seriously and double-checks orders.",
        scene: "The Golden Bowl is half full. You carry a notepad and a pen.",
        opening: "[A customer sits down at a table. You walk over with the menu.]",
        openingKnown: "[{name} sits down at a table. You recognise them and walk over with the menu.]",
        reference: {
          title: n("Menu", "菜单", "メニュー", "메뉴", "Carta"),
          items: [
            {
              label: n("Beef noodle soup", "牛肉面", "牛肉麺", "소고기 국수", "Sopa de fideos con ternera"),
              price: n("$14", "78元", "¥1,200", "12,000원", "12 €"),
              note: "contains wheat; mildly spicy, can be made not spicy",
            },
            {
              label: n("Fried rice", "炒饭", "チャーハン", "볶음밥", "Arroz frito"),
              price: n("$11", "58元", "¥900", "9,000원", "9 €"),
              note: "contains egg; vegetarian version available",
            },
            {
              label: n("Dumplings (10)", "饺子（10个）", "餃子（10個）", "만두 (10개)", "Empanadillas chinas (10)"),
              price: n("$12", "68元", "¥800", "10,000원", "10 €"),
              note: "pork & cabbage or vegetable; contains wheat",
            },
            {
              label: n("Chicken salad", "鸡肉沙拉", "チキンサラダ", "치킨 샐러드", "Ensalada de pollo"),
              price: n("$13", "72元", "¥1,000", "11,000원", "11 €"),
              note: "peanut dressing (can swap for sesame dressing)",
            },
            {
              label: n("Mapo tofu", "麻婆豆腐", "麻婆豆腐", "마파두부", "Tofu mapo"),
              price: n("$12", "62元", "¥950", "10,000원", "10 €"),
              note: "very spicy; contains pork; no dairy",
            },
            {
              label: n("Vegetable stir-fry", "清炒时蔬", "野菜炒め", "채소 볶음", "Salteado de verduras"),
              price: n("$10", "48元", "¥850", "8,000원", "8 €"),
              note: "vegan, not spicy, no nuts",
            },
            {
              label: n("Cheesecake", "芝士蛋糕", "チーズケーキ", "치즈케이크", "Tarta de queso"),
              price: n("$7", "38元", "¥500", "6,000원", "5 €"),
              note: "contains dairy and wheat",
            },
            {
              label: n("Lemonade / tea / soda", "柠檬水 / 茶 / 汽水", "レモネード／お茶／ソーダ", "레모네이드 / 차 / 탄산음료", "Limonada / té / refresco"),
              price: n("$4", "20元", "¥350", "3,000원", "3 €"),
              note: "",
            },
          ],
        },
        freeChat: "There is no particular task: be a friendly waiter (take an order if they want, recommend dishes, small talk).",
      },
    },
  ],
  tasks: [
    {
      id: "restaurant-order",
      level: 1,
      goal: n("Order {dish} and a drink at the restaurant.", "在餐厅点{dish}和一杯饮料。", "レストランで{dish}と飲み物を注文しよう。", "식당에서 {dish}, 그리고 음료 하나 주문하기.", "Pide {dish} y una bebida en el restaurante."),
      hidden: "The customer wants {dish} and a drink. The task is complete once both the dish and a drink are ordered and confirmed.",
      opening: "[A customer sits down at a table. You walk over with the menu.]",
      vars: {
        dish: [
          n("beef noodle soup", "牛肉面", "牛肉麺", "소고기 국수", "una sopa de fideos con ternera"),
          n("fried rice", "炒饭", "チャーハン", "볶음밥", "arroz frito"),
          n("dumplings", "饺子", "餃子", "만두", "empanadillas chinas"),
          n("a chicken salad", "鸡肉沙拉", "チキンサラダ", "치킨 샐러드", "una ensalada de pollo"),
        ],
      },
      complications: [
        "The {dish} is sold out tonight; apologise and recommend something else. The task completes if they choose another dish plus a drink.",
        "You mishear their drink order at first and repeat back the wrong drink; let them correct you.",
      ],
    },
    {
      id: "restaurant-allergy",
      level: 2,
      goal: n("Order a main dish, and explain that you {restriction}.", "点一道主菜，并说明你{restriction}。", "メイン料理を注文して、こう伝えよう：{restriction}。", "메인 요리를 주문하고 이렇게 설명하기: {restriction}.", "Pide un plato principal y explica que {restriction}."),
      hidden: "The customer has a dietary restriction that they will need to tell you about: they {restriction}. Act as if you don't know this until they say it: don't ask about diets or allergies and don't hint at this restriction before they bring it up (if they order something unsafe without explaining, just take the order normally). Once they explain it, help them like a careful waiter: ask follow-up questions, check with the kitchen, suggest safe dishes. The task is complete once the restriction is clearly understood and a safe dish is ordered.",
      opening: "[A customer sits down at a table. You walk over with the menu.]",
      vars: {
        restriction: [
          n("are allergic to peanuts", "对花生过敏", "ピーナッツアレルギーがある", "땅콩 알레르기가 있음", "eres alérgico a los cacahuetes"),
          n("are vegetarian", "吃素", "ベジタリアンだ", "채식주의자임", "eres vegetariano"),
          n("can't eat spicy food", "不能吃辣", "辛いものが食べられない", "매운 음식을 못 먹음", "no puedes comer picante"),
          n("can't have dairy (milk, cheese)", "不能吃奶制品", "乳製品（牛乳・チーズ）がだめ", "유제품(우유, 치즈)을 못 먹음", "no puedes tomar lácteos (leche, queso)"),
        ],
      },
      complications: [
        "The first dish they pick secretly contains the problem ingredient. Warn them only if they have clearly explained the restriction.",
        "The kitchen says they can change one dish to make it safe, but it takes 10 extra minutes. Offer this.",
      ],
    },
    {
      id: "restaurant-split",
      level: 3,
      goal: n("You ate with a friend who stepped outside. Ask for the bill and split it: {split}.", "你和朋友一起吃饭，朋友出去了。请服务员结账，并{split}。", "友だちと食事をしたけれど、友だちは外に出ている。お会計を頼んで、こう払おう：{split}。", "친구랑 밥을 먹었는데 친구가 잠깐 나갔어요. 계산서를 달라고 하고 이렇게 내기: {split}.", "Comiste con un amigo que ha salido un momento. Pide la cuenta y pagad así: {split}."),
      hidden: "The customer finished dinner with a friend (the friend has stepped outside). Bill: beef noodle soup, dumplings, two lemonades, total $42. They want to: {split}. Handle it like a real waiter: ask how they want to pay, do the maths, clarify card or cash. The task is complete once the split is agreed and they know what they owe.",
      opening: "[A customer at a table raises a hand to get your attention. Their plates are empty.]",
      vars: {
        split: [
          n("split the total evenly", "平均分摊（AA制）", "割り勘で半分ずつ", "반반씩 나눠서", "a partes iguales"),
          n("each pay for what they ordered (you had the noodle soup and one lemonade)", "各付各的（你点了牛肉面和一杯柠檬水）", "それぞれ自分の分（あなたは牛肉麺とレモネード1杯）", "각자 먹은 만큼 (나는 소고기 국수와 레모네이드 한 잔)", "cada uno lo suyo (tú tomaste la sopa de fideos y una limonada)"),
          n("pay the whole bill yourself but on two different cards", "你一个人付全部，但用两张卡分开刷", "全額あなたが払うが、カード2枚に分けて", "전부 내가 내지만 카드 두 장으로 나눠서", "pagas tú todo, pero con dos tarjetas distintas"),
        ],
      },
      complications: [
        "The bill you bring at first includes a dessert they never ordered. Fix it only if they notice and point it out.",
        "The card machine only accepts one card per table tonight; work out another solution with them.",
      ],
    },
    {
      id: "favour-chen-taste",
      level: 2,
      favour: true,
      goal: n("Chen asked you to taste his new spring onion pancake and tell him honestly what you think.", "老陈请你尝尝他的新菜葱油饼，并诚实地告诉他你的感受。", "チェンさんの新メニュー「ねぎ焼き」を味見して、正直な感想を伝えよう。", "천 씨의 새 메뉴 파전을 맛보고 솔직한 느낌 말해 주기.", "Chen te pidió probar su nueva torta de cebolleta y decirle con sinceridad qué te parece."),
      hidden: "You asked this person to taste your new dish: spring onion pancakes, your daughter's favourite. Serve a piece, then ask what they think (taste, too salty or oily?, would they order it, what price feels right). Take their honest feedback seriously. The task is complete once they've given a real opinion with at least one reason.",
      vars: {},
      complications: [],
      opening: "[Your friend sits down. You remember they promised to taste your new dish.]",
    },
    {
      id: "fw-meal",
      level: 1,
      quest: "firstweek",
      goal: n("Have dinner at the Golden Bowl. If something goes wrong with your order, sort it out politely.", "在金碗餐厅吃晚饭。如果点的菜出了问题，礼貌地解决它。", "ゴールデンボウルで夕食を食べよう。注文に問題があったら、ていねいに解決しよう。", "골든볼 식당에서 저녁을 드세요. 주문에 문제가 생기면 정중하게 해결하세요.", "Cena en el Golden Bowl. Si algo sale mal con tu pedido, soluciónalo con educación."),
      hidden: "The customer orders a meal. The task is complete only once they have actually received the dish they wanted (if anything went wrong with the order, it must have been put right first) and you've checked that everything is fine.",
    },
  ],
  items: [
    {
      id: "beef_noodle_soup",
      effect: "full",
      art: { kind: "bowl", food: "noodles" },
      name: n("Beef noodle soup", "牛肉面", "牛肉麺", "소고기 국수", "Sopa de fideos con ternera"),
    },
    {
      id: "fried_rice",
      effect: "full",
      art: { kind: "bowl", food: "rice" },
      name: n("Fried rice", "炒饭", "チャーハン", "볶음밥", "Arroz frito"),
    },
    {
      id: "dumplings",
      effect: "full",
      art: { kind: "plate", food: "dumplings" },
      name: n("Dumplings", "饺子", "餃子", "만두", "Empanadillas chinas"),
    },
    {
      id: "chicken_salad",
      effect: "full",
      art: { kind: "bowl", food: "salad" },
      name: n("Chicken salad", "鸡肉沙拉", "チキンサラダ", "치킨 샐러드", "Ensalada de pollo"),
    },
    {
      id: "mapo_tofu",
      effect: "fire",
      art: { kind: "bowl", food: "tofu" },
      name: n("Mapo tofu", "麻婆豆腐", "麻婆豆腐", "마파두부", "Tofu mapo"),
    },
    {
      id: "veg_stir_fry",
      effect: "full",
      art: { kind: "bowl", food: "veg" },
      name: n("Vegetable stir-fry", "清炒时蔬", "野菜炒め", "채소 볶음", "Salteado de verduras"),
    },
    {
      id: "cheesecake",
      effect: "sweet",
      art: { kind: "plate", food: "cheesecake" },
      name: n("Cheesecake", "芝士蛋糕", "チーズケーキ", "치즈케이크", "Tarta de queso"),
    },
    {
      id: "lemonade",
      effect: "sparkle",
      art: { kind: "glass", liquid: "#f6e27a" },
      name: n("Lemonade", "柠檬水", "レモネード", "레모네이드", "Limonada"),
    },
    {
      id: "tea_pot",
      effect: "calm",
      art: { kind: "teapot", color: "#e9806e" },
      name: n("Pot of tea", "一壶茶", "ポットのお茶", "주전자 차", "Tetera de té"),
    },
    {
      id: "soda",
      effect: "speed",
      art: { kind: "glass", liquid: "#8a3a2a", bubbles: true },
      name: n("Soda", "汽水", "ソーダ", "탄산음료", "Refresco"),
    },
    {
      id: "tangyuan",
      event: "lunar_new_year",
      effect: "sweet",
      art: { kind: "bowl", food: "tangyuan" },
      name: n("Tangyuan (sweet rice balls)", "汤圆", "湯圓（白玉だんごスープ）", "탕위안 (찹쌀 경단)", "Tangyuan (bolitas de arroz dulces)"),
    },
  ],
  expressions: [
    {
      id: "ko-seobiseu",
      lang: "ko",
      places: ["restaurant", "market"],
      text: "서비스",
      register: "casual",
      minLevel: 2,
      reviewed: false,
      meaning: n("something free, on the house", "免费赠送的", "おまけ、サービス", "", "invitación de la casa"),
      note: n("Not \"service\" in the English sense: a small extra the shop gives you for free.", "不是英语里的“服务”，而是店家免费多给你的小东西。", "英語の service ではなく、お店が無料でくれるおまけのこと。", "", "No es «servicio»: es algo extra que la tienda te regala."),
    },
    {
      id: "zh-maidan",
      lang: "zh",
      text: "买单",
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("the bill, please / to pay", "", "お会計", "계산", "la cuenta"),
      note: n("Call out \"服务员，买单！\" to pay at a restaurant.", "", "レストランで「服务员，买单！」と言って会計する。", "식당에서 \"服务员，买单！\"이라고 하면 계산해요.", "En un restaurante se dice «服务员，买单！» para pagar."),
    },
    {
      id: "ja-ohiya",
      lang: "ja",
      text: "お冷",
      match: ["お冷"],
      register: "service",
      minLevel: 3,
      reviewed: false,
      meaning: n("(free) glass of cold water", "（免费的）冰水", "", "(무료) 찬물", "vaso de agua fría (gratis)"),
      note: n("Restaurants bring water for free; ask for a refill with \"お冷ください\".", "餐厅会免费送水，续杯说“お冷ください”。", "", "식당에서 물은 무료예요. 더 달라고 할 때 \"お冷ください\".", "Los restaurantes traen agua gratis; para más, «お冷ください»."),
    },
    {
      id: "en-check",
      lang: "en",
      text: "the check",
      match: ["the check"],
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("", "账单", "お会計（伝票）", "계산서", "la cuenta"),
      note: n("", "美国说 \"the check\"（英国说 \"the bill\"）。一般坐在座位上结账，还要加小费。", "アメリカでは \"the check\"（イギリスは \"the bill\"）。席で払い、チップも足す。", "미국에서는 \"the check\"(영국은 \"the bill\"). 자리에서 계산하고 팁도 더해요.", "En EE. UU. se dice «the check» (en Reino Unido «the bill»). Se paga en la mesa y se deja propina."),
    },
    {
      id: "en-box",
      lang: "en",
      text: "a box",
      match: ["to-go box", "a box for", "box that up", "box it up"],
      register: "casual",
      minLevel: 2,
      reviewed: false,
      meaning: n("", "打包盒", "持ち帰り用の容器", "포장 용기", "un envase para llevar"),
      note: n("", "\"Want a box for that?\" = 剩下的要打包吗？在美国很常见。", "\"Want a box for that?\" = 残りを持ち帰りますか？アメリカではごく普通。", "\"Want a box for that?\" = 남은 거 싸 드릴까요? 미국에서는 아주 흔해요.", "«Want a box for that?» = ¿le pongo lo que sobra para llevar? Muy normal en EE. UU."),
    },
    {
      id: "es-tapa",
      lang: "es",
      places: ["restaurant", "market"],
      text: "tapa",
      match: ["tapa", "tapas", "tapita"],
      register: "neutral",
      minLevel: 3,
      reviewed: false,
      meaning: n("small snack (sometimes free with a drink)", "小吃（有时点饮料免费送）", "小皿料理（飲み物に無料で付くことも）", "작은 안주 (음료에 무료로 나오기도)", ""),
      note: n("In some cities a free tapa comes with each drink.", "在西班牙一些城市，每点一杯饮料就送一份小吃。", "スペインの一部の町では、飲み物ごとに無料のタパが付く。", "스페인 일부 도시에서는 음료마다 무료 타파가 나와요.", ""),
    },
  ],
  cultureTips: [],
  signs: [],
};
