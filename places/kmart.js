// Dalbit 24: a Korean convenience store (편의점) in K-Town.
//
// Place checklist
// 1. Communication unique to this place: Korean convenience-store routines at the till: 1+1 deals
//    ("1+1이에요, 하나 더 가져오세요"), the bag question (bags cost extra: "봉투 필요하세요?"), the receipt
//    question ("영수증 버려 드릴까요?"), and asking where the hot water / microwave is. You take things
//    off the shelves yourself and bring them to the counter, like a real 편의점. (Advanced) the till
//    forgets the 1+1 discount: read the receipt and sort it out politely.
// 2. Real-life need or interest hook: both: everyday life in Korea (or a Korean neighbourhood
//    abroad), and an interest hook (convenience-store ramyeon at the window, as in K-dramas).
// 3. Multiplayer hook: eat ramyeon together at the window counter (players eating there at the
//    same time are told so); share the free half of a 1+1 with a friend (🎁 in the bag).
// 4. IP-safe: Dalbit 24 and its products are fictional and generic (cup ramyeon, triangle kimbap,
//    banana milk…); no real chains, brands or logos.
//
// Format: see places/README.md. The basket, till (1+1, bag, receipt), hot water and microwave, and
// eating together: server/kmart.js; the browser side: public/js/ui/kmart.js.
import { n } from "./_kit.js";
import { money } from "../shared/money.js";

const LANGS = ["en", "zh", "ja", "ko", "es"];
// prices: in the currency of the language being learned (shared/money.js)
const pr = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const priceText = prices => n(...LANGS.map(l => money(prices[l], l)));

const ITEMS = [
  { id: "ramyeon_spicy", promo: "1+1", prices: pr(2.49, 8, 230, 1800, 1.95),
    cook: { at: "hotwater", into: "ramyeon_spicy_ready" },
    art: { kind: "cupnoodle", color: "#e05d5d" },
    name: n("Spicy cup ramyeon", "辣味杯装拉面", "辛口カップラーメン", "매운 컵라면", "Ramyeon picante de vaso") },
  { id: "ramyeon_mild", prices: pr(1.99, 6, 180, 1500, 1.5),
    cook: { at: "hotwater", into: "ramyeon_mild_ready" },
    art: { kind: "cupnoodle", color: "#ffb703" },
    name: n("Mild cup ramyeon", "不辣杯装拉面", "マイルドカップラーメン", "순한 컵라면", "Ramyeon suave de vaso") },
  { id: "samgak", promo: "1+1", effect: "full", prices: pr(2.29, 7, 160, 1400, 1.6),
    art: { kind: "samgak" },
    name: n("Triangle kimbap (tuna mayo)", "三角饭团（金枪鱼蛋黄酱）", "三角キンパ（ツナマヨ）", "삼각김밥 (참치마요)", "Kimbap triangular (atún con mayonesa)") },
  { id: "dosirak", effect: "brr", prices: pr(6.99, 22, 550, 4800, 5.5),
    cook: { at: "microwave", into: "dosirak_warm" },
    art: { kind: "dosirak" },
    name: n("Lunchbox (dosirak), cold", "便当（凉的）", "お弁当（冷たい）", "도시락 (차가움)", "Fiambrera (dosirak), fría") },
  { id: "banana_milk", promo: "1+1", effect: "sweet", prices: pr(2.49, 8, 160, 1700, 1.8),
    art: { kind: "milkjar" },
    name: n("Banana milk", "香蕉牛奶", "バナナ牛乳", "바나나 우유", "Leche de plátano") },
  { id: "shrimp_crackers", effect: "sparkle", prices: pr(2.29, 7, 150, 1500, 1.5),
    art: { kind: "chips", color: "#f28c28" },
    name: n("Shrimp crackers", "虾条", "えびせん", "새우 과자", "Galletas de gamba") },
  // made in the store (hot water / microwave): never on a shelf
  { id: "ramyeon_spicy_ready", effect: "fire", art: { kind: "cupnoodle", color: "#e05d5d", ready: true },
    name: n("Spicy ramyeon, steaming hot", "热腾腾的辣味拉面", "あつあつの辛口ラーメン", "뜨끈한 매운 라면", "Ramyeon picante bien caliente") },
  { id: "ramyeon_mild_ready", effect: "full", art: { kind: "cupnoodle", color: "#ffb703", ready: true },
    name: n("Mild ramyeon, steaming hot", "热腾腾的不辣拉面", "あつあつのマイルドラーメン", "뜨끈한 순한 라면", "Ramyeon suave bien caliente") },
  { id: "dosirak_warm", effect: "full", art: { kind: "dosirak", warm: true },
    name: n("Lunchbox (dosirak), warm", "便当（热好了）", "お弁当（温め済み）", "도시락 (따뜻함)", "Fiambrera (dosirak), caliente") },
  { id: "kmart_receipt", art: { kind: "doc", accent: "#00a6a6" },
    name: n("Dalbit 24 receipt", "月光24小票", "タルビッ24のレシート", "달빛24 영수증", "Tique de Dalbit 24") },
];

export default {
  id: "kmart",
  district: "ktown",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Dalbit 24, a Korean convenience store (편의점) in Koreatown, Los Angeles, USA", culture: "a Korean-style convenience store in LA: you take things off the shelves yourself, 1+1 deals, bags cost extra, hot water and a microwave for cup ramyeon, a window counter to eat at; prices in US dollars", menuLang: "ko" },
  name: n("Dalbit 24 convenience store", "月光24便利店", "タルビッ24（コンビニ）", "달빛24 편의점", "Tienda Dalbit 24"),
  groups: ["shop", "!all"],
  building: {
    x: 1280, y: -910, w: 240, h: 220, door: 80, doorSide: "south",
    counter: { dx: 150, dy: 100, w: 70, h: 22 },
    floor: "#eef6f6", wall: "#00a6a6", accent: "#ffb703", sign: "🏪",
    style: { wall: "#eef6ff", trim: "#00a6a6", roof: "#ffb703", awning: ["#00a6a6", "#ffffff"] },
    decor: false,
  },
  interior: { art: "kmart", floor: "tiles" },
  dialogue: { art: "kmart" },
  audio: { music: "ktown", ambience: "indoor" },
  research: { tags: ["survival", "interest", "korea"] },
  // The self-service store (server/kmart.js): take things off the shelves into your basket, pay at
  // the counter, then use the hot water / microwave corner and eat at the window counter.
  store: {
    shelves: [
      { id: "fridge", x: 1370, y: -854, items: ["banana_milk", "samgak", "dosirak"],
        name: n("Fridge", "冷柜", "冷蔵ケース", "냉장고", "Nevera") },
      { id: "ramyeon", x: 1356, y: -810, items: ["ramyeon_spicy", "ramyeon_mild"],
        name: n("Ramyeon shelf", "拉面货架", "ラーメンの棚", "라면 진열대", "Estante de ramyeon") },
      { id: "snacks", x: 1356, y: -760, items: ["shrimp_crackers"],
        name: n("Snack shelf", "零食货架", "お菓子の棚", "과자 진열대", "Estante de aperitivos") },
    ],
    shelfReach: 34,
    // the hot water dispenser and the microwave share a little table by the left wall
    corner: { x: 1312, y: -724, reach: 44 },
    window: { x: 1477, y: -720, reach: 60 },
    basketMax: 8,
    bag: { prices: pr(0.1, 0.3, 5, 100, 0.15) },
    cookMs: { hotwater: 20_000, microwave: 8_000 }, // "3 minutes" for ramyeon, shortened
  },
  characters: [
    {
      id: "kmartclerk",
      order: 13,
      x: 1465,
      y: -830,
      color: "#00a6a6",
      name: n("Convenience Store Clerk", "便利店店员", "コンビニの店員", "편의점 알바생", "Dependiente de la tienda"),
      voice: { gender: "m", pitch: 1.02, rate: 1.08 },
      look: {
        look: { skin: "light", hair: "short", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "white" }, bottom: { itemId: "trousers", color: "black" } },
        apron: "#00a6a6",
      },
      route: [[185, 80, 9000], [205, 72, 3000], [185, 80, 6000], [165, 76, 3000]],
      persona: {
        roleShort: "convenience store clerk",
        displayName: n("Minho", "民浩", "ミンホ", "민호", "Minho"),
        role: "part-time clerk (알바생) at Dalbit 24, a Korean convenience store (편의점) in K-Town; a university student who works evening shifts",
        personality: "Polite, quick and a little sleepy; uses standard service speech (손님, -세요/-요). Kind to newcomers: happy to explain the 1+1 deals, where the hot water is, and how to eat ramyeon at the window. Has strong opinions about the best ramyeon.",
        scene: "You're behind the till at Dalbit 24. Fridges hum along the back wall, shelves of cup ramyeon with bright 1+1 stickers, a hot-water dispenser and a microwave in the corner, and a window counter where students eat ramyeon.",
        opening: "[A customer walks up to the till.]",
        openingKnown: "[{name} walks up to the till. You recognise them: a regular!]",
        knowledge: "Customers take things off the shelves themselves and bring them to the till; you ring up what's on the counter. 1+1 means buy one, get one free; bags cost a little extra; the hot water and the microwave are self-service in the corner by the left wall; customers eat at the window counter.",
        reference: {
          title: n("Dalbit 24", "月光24", "タルビッ24", "달빛24", "Dalbit 24"),
          items: ITEMS.filter(i => i.prices).map(i => ({ label: i.name, price: priceText(i.prices), note: i.promo || "" })),
        },
        freeChat: "There is no particular task: be a friendly convenience-store clerk (ring up what they bring, the bag question, recommend a ramyeon, chat a little if the store is quiet).",
      },
    },
  ],
  tasks: [
    {
      id: "kmart-ramyeon",
      level: 1,
      goal: n("At Dalbit 24, take a cup ramyeon off the shelf, pay for it at the till and answer the bag question. Then make it at the hot water!",
        "在月光24便利店从货架上拿一碗杯面，到收银台结账，回答店员关于袋子的问题。然后去热水机泡面吧！",
        "タルビッ24でカップラーメンを棚から取り、レジで払って、袋について聞かれたら答えよう。それからお湯を入れよう！",
        "달빛24에서 컵라면을 진열대에서 골라 계산하고, 봉투 질문에 대답하기. 그다음 뜨거운 물을 부어 보세요!",
        "En Dalbit 24, coge un ramyeon de vaso del estante, págalo en la caja y responde a la pregunta de la bolsa. ¡Luego prepáralo con el agua caliente!"),
      hidden: "The customer brings a cup ramyeon to the till. Ring it up, ask whether they need a bag (it costs a little extra), and ring up the sale with \"checkout\". If they ask, the hot water is in the corner by the left wall. Complete once you've rung it up.",
      complications: ["The card reader is slow today: ask them to insert / tap their card again."],
    },
    {
      id: "kmart-oneplusone",
      level: 2,
      goal: n("At Dalbit 24, buy {item} (it's on 1+1). Ask how the deal works, and answer the bag and receipt questions.",
        "在月光24便利店买{item}（正在买一送一）。问问这个优惠怎么用，并回答袋子和小票的问题。",
        "タルビッ24で{item}を買おう（1+1セール中）。セールの仕組みを聞いて、袋とレシートの質問に答えよう。",
        "달빛24에서 {item} 사기 (1+1 행사 중). 행사가 어떻게 되는지 묻고, 봉투와 영수증 질문에 대답하기.",
        "En Dalbit 24, compra {item} (está en 1+1). Pregunta cómo funciona la oferta y responde a las preguntas de la bolsa y el tique."),
      hidden: "The customer buys {item}, which is on 1+1 (buy one, get one free). Explain the deal (if they only brought one, tell them they can take another one free: the till adds it), ask about the bag (extra cost) and the receipt, then ring up the sale. Complete once they've asked about the deal and you've rung it up.",
      vars: { item: ITEMS.filter(i => i.promo).map(i => i.name) },
      complications: ["Ask whether they have a points card (포인트 적립): they get points on every purchase."],
    },
    {
      id: "kmart-microwave",
      level: 2,
      goal: n("Buy a lunchbox (dosirak) at Dalbit 24 and ask where you can heat it up. Then heat it in the microwave.",
        "在月光24便利店买一个便当，问问在哪里可以加热。然后用微波炉热一下。",
        "タルビッ24でお弁当を買って、どこで温められるか聞こう。それから電子レンジで温めよう。",
        "달빛24에서 도시락을 사고 어디서 데울 수 있는지 물어보기. 그다음 전자레인지에 데워 보세요.",
        "Compra una fiambrera (dosirak) en Dalbit 24 y pregunta dónde puedes calentarla. Luego caliéntala en el microondas."),
      hidden: "The customer buys a dosirak and asks where to heat it. In Korean convenience stores customers heat it themselves: the microwave is in the corner by the left wall, next to the hot water (about 1–2 minutes; take the lid off a little). Ring up the sale with \"checkout\". Complete once they've asked and you've rung it up.",
      complications: ["The microwave has a little sign: \"don't heat cans or foil\"; mention it."],
    },
    {
      id: "kmart-banana",
      level: 1,
      goal: n("At Dalbit 24, buy a banana milk from the fridge and tell the clerk you don't need a bag.",
        "在月光24便利店从冷柜拿一瓶香蕉牛奶去结账，告诉店员不需要袋子。",
        "タルビッ24で冷蔵庫からバナナ牛乳を取って会計し、袋はいらないと伝えよう。",
        "달빛24에서 냉장고에서 바나나우유를 골라 계산하고, 봉투는 필요 없다고 말하기.",
        "En Dalbit 24, compra una leche de plátano de la nevera y dile al dependiente que no necesitas bolsa."),
      hidden: "The customer brings a banana milk to the till. Ring it up and ask whether they need a bag (it costs a little extra). Complete once you've rung it up and they've answered about the bag.",
      complications: ["Tell them banana milk is on 1+1 today, so they can take another one for free."],
    },
    {
      id: "kmart-help",
      level: 3,
      goal: n("A tourist next to you at Dalbit 24 can't eat spicy food. Ask the clerk which cup ramyeon isn't spicy, and buy it for them.",
        "月光24便利店里你旁边的游客不能吃辣。问店员哪种杯面不辣，然后帮他买一碗。",
        "タルビッ24で隣の観光客は辛いものが食べられない。どのカップラーメンが辛くないか店員さんに聞いて、代わりに買ってあげよう。",
        "달빛24에서 옆에 있는 관광객이 매운 걸 못 먹어요. 점원에게 어떤 컵라면이 안 매운지 묻고 대신 사 주기.",
        "Un turista a tu lado en Dalbit 24 no puede comer picante. Pregunta al dependiente qué ramyeon de vaso no pica y cómpraselo."),
      hidden: "The customer is helping a tourist who can't eat spicy food. When they ask, explain which cup ramyeon is mild (the yellow one) and which is very spicy (the red one, 매운맛). Complete once they've asked and you've rung up the mild one.",
      complications: ["The mild one is easy to miss (bottom row of the ramyeon shelf, behind the spicy ones): tell them exactly where to look, and wait for them to bring it to the till (you can only ring up what they bring)."],
    },
    {
      id: "kmart-receipt",
      level: 3,
      till: "no-promo", // the till forgets the 1+1 discount the first time (server/kmart.js)
      goal: n("At Dalbit 24, buy two {item} (1+1), keep the receipt and check it. If something's wrong, sort it out politely.",
        "在月光24便利店买两个{item}（买一送一），留下小票并检查一下。如果有问题，礼貌地解决。",
        "タルビッ24で{item}を2つ（1+1）買い、レシートをもらって確認しよう。何かおかしければ、丁寧に解決しよう。",
        "달빛24에서 {item} 두 개(1+1)를 사고 영수증을 받아서 확인하기. 뭔가 잘못됐으면 공손하게 해결하기.",
        "En Dalbit 24, compra dos {item} (1+1), quédate el tique y revísalo. Si algo está mal, resuélvelo con educación."),
      hidden: "The customer buys two {item} on 1+1. The till has a glitch you don't notice: the first time you ring up, it charges full price for both. Don't hint at it. If the customer points it out, check the receipt, apologise, and set checkout.fix_receipt to true (the till reprints it with the 1+1 discount). Complete once the receipt is fixed.",
      vars: { item: ITEMS.filter(i => i.promo).map(i => i.name) },
    },
  ],
  items: ITEMS,
  expressions: [
    { id: "ko-bongtu", lang: "ko", text: "봉투 필요하세요?", match: ["봉투 필요하세요", "봉투 필요하세요?", "봉투 드릴까요"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Do you need a bag?", "需要袋子吗？", "袋は必要ですか？", "", "¿Necesita bolsa?"),
      note: n("Bags cost a little extra in Korea, so the clerk always asks. Answer \"네, 주세요\" (yes, please) or \"아니요, 괜찮아요\" (no, I'm fine).", "在韩国袋子要另外付钱，所以店员一定会问。回答\"네, 주세요\"（要）或\"아니요, 괜찮아요\"（不用了）。", "韓国では袋は有料なので必ず聞かれる。「네, 주세요」（はい）か「아니요, 괜찮아요」（大丈夫です）で答えよう。", "", "En Corea la bolsa se paga aparte, así que siempre preguntan. Responde «네, 주세요» (sí, por favor) o «아니요, 괜찮아요» (no, gracias).") },
    { id: "ko-wonplus", lang: "ko", text: "원 플러스 원", match: ["원 플러스 원", "원플원", "1+1"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("1+1: buy one, get one free", "买一送一", "1つ買うともう1つ無料", "", "1+1: compra uno y llévate otro gratis"),
      note: n("Written 1+1 on the sticker, said 원 플러스 원 (often 원플원). There's also 2+1.", "贴纸上写1+1，读作원 플러스 원（常说원플원）。也有2+1。", "シールには1+1、読み方は원 플러스 원（よく원플원）。2+1もある。", "", "En la pegatina pone 1+1 y se dice 원 플러스 원 (o 원플원). También hay 2+1.") },
    { id: "ko-hana-deo", lang: "ko", text: "하나 더 가져오세요", match: ["하나 더 가져오세요", "하나 더 가져오셔도 돼요", "하나 더 가져가세요"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Go grab one more (it's free)", "再拿一个吧（免费的）", "もう1つ持ってきてください（無料です）", "", "Coja otro más (es gratis)"),
      note: n("What the clerk says when you bring only one 1+1 item.", "你只拿了一个1+1商品时，店员会这样说。", "1+1の商品を1つだけ持ってきたときに店員が言う。", "", "Lo que dice el dependiente si solo llevas uno de un producto 1+1.") },
    { id: "ko-receipt", lang: "ko", text: "영수증 버려 드릴까요?", match: ["영수증 버려 드릴까요", "영수증 필요하세요", "영수증 드릴까요"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Shall I throw the receipt away for you?", "小票帮您扔掉吗？", "レシートは捨てておきましょうか？", "", "¿Le tiro el tique?"),
      note: n("Very common in Korea: most people answer \"네, 버려 주세요\". Say \"영수증 주세요\" if you want it.", "在韩国很常见：多数人回答\"네, 버려 주세요\"（好，扔了吧）。想要的话说\"영수증 주세요\"。", "韓国ではよく聞く。たいてい「네, 버려 주세요」（捨ててください）と答える。欲しいときは「영수증 주세요」。", "", "Muy típico en Corea: casi todos responden «네, 버려 주세요». Si lo quieres, di «영수증 주세요».") },
    { id: "ko-card", lang: "ko", text: "카드 꽂아 주세요", match: ["카드 꽂아 주세요", "카드 꽂아주세요"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Please insert your card", "请插卡", "カードを差し込んでください", "", "Inserte la tarjeta, por favor"),
      note: n("꽂다 = to insert (a card into the reader).", "꽂다 = 插（卡）。", "꽂다＝（カードを）差し込む。", "", "꽂다 = insertar (la tarjeta).") },
    { id: "en-bogo", lang: "en", text: "BOGO", match: ["BOGO", "buy one, get one", "buy one get one"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("", "买一送一", "1つ買うと1つ無料", "원 플러스 원 (1+1)", "2x1"),
      note: n("", "US stores write BOGO (\"buy one, get one free\"), said \"BOH-go\".", "アメリカの店ではBOGO（buy one, get one free）と書き、「ボーゴー」と読む。", "미국 가게에서는 BOGO(buy one, get one free)라고 쓰고 '보고'라고 읽어요.", "En EE. UU. se escribe BOGO («buy one, get one free») y se pronuncia «bou-gou».") },
    { id: "en-receipt", lang: "en", text: "Do you want your receipt?", match: ["want your receipt", "want the receipt", "receipt in the bag"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("", "小票要吗？", "レシートはいりますか？", "영수증 드릴까요?", "¿Quiere el tique?"),
      note: n("", "也常听到\"Receipt in the bag?\"（小票放袋子里吗？）。", "「Receipt in the bag?」（レシートは袋に入れますか）もよく聞く。", "\"Receipt in the bag?\"(영수증 봉투에 넣어 드릴까요?)도 자주 들어요.", "También se oye «Receipt in the bag?» (¿El tique en la bolsa?).") },
    { id: "zh-maiyisongyi", lang: "zh", text: "买一送一", register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("buy one, get one free", "", "1つ買うと1つ無料", "원 플러스 원 (1+1)", "2x1"),
      note: n("Also 第二件半价 (second one half price).", "", "「第二件半价」（2つ目半額）もよく見る。", "第二件半价(두 번째 반값)도 자주 봐요.", "También 第二件半价 (la segunda a mitad de precio).") },
    { id: "zh-daizi", lang: "zh", text: "要袋子吗？", match: ["要袋子吗", "需要袋子吗"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Do you need a bag?", "", "袋はいりますか？", "봉투 필요하세요?", "¿Necesita bolsa?"),
      note: n("Bags usually cost a few jiao in China too.", "", "中国でも袋はたいてい有料（数角）。", "중국에서도 봉투는 보통 몇 마오 내야 해요.", "En China la bolsa también suele costar unos céntimos.") },
    { id: "ja-atatame", lang: "ja", text: "温めますか？", match: ["温めますか", "あたためますか"], register: "polite", minLevel: 2, reviewed: false,
      meaning: n("Shall I heat it up?", "要帮您加热吗？", "", "데워 드릴까요?", "¿Se lo caliento?"),
      note: n("In Japan the clerk heats your bento; in Korea you usually do it yourself.", "在日本店员会帮你热便当；在韩国一般自己热。", "", "일본에서는 점원이 도시락을 데워 주고, 한국에서는 보통 직접 데워요.", "En Japón el dependiente te calienta el bento; en Corea normalmente lo haces tú.") },
    { id: "ja-fukuro", lang: "ja", text: "袋はご利用ですか？", match: ["袋はご利用ですか", "袋はいりますか", "袋ご利用ですか"], register: "polite", minLevel: 2, reviewed: false,
      meaning: n("Would you like a bag?", "需要袋子吗？", "", "봉투 필요하세요?", "¿Quiere bolsa?"),
      note: n("Japanese stores have charged for bags since 2020.", "日本从2020年起袋子要收费。", "", "일본은 2020년부터 봉투가 유료예요.", "En Japón las bolsas se cobran desde 2020.") },
    { id: "es-dosporuno", lang: "es", text: "2x1", match: ["2x1", "dos por uno"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("buy one, get one free", "买一送一", "1つ買うと1つ無料", "원 플러스 원 (1+1)", ""),
      note: n("Written 2x1, said \"dos por uno\".", "写作2x1，读作\"dos por uno\"。", "2x1と書いて「dos por uno」と読む。", "2x1이라고 쓰고 'dos por uno'라고 읽어요.", "") },
    { id: "es-bolsa", lang: "es", text: "¿Necesita bolsa?", match: ["necesita bolsa", "quiere bolsa", "necesitas bolsa"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("Do you need a bag?", "需要袋子吗？", "袋はいりますか？", "봉투 필요하세요?", ""),
      note: n("In Spain bags cost a few cents.", "在西班牙袋子要几分钱。", "スペインでは袋は数セント。", "스페인에서는 봉투가 몇 센트예요.", "") },
  ],
  cultureTips: [
    { id: "kmart-oneplusone", firstVisit: true,
      title: n("1+1 and 2+1 stickers", "1+1 和 2+1 贴纸", "1+1と2+1のシール", "1+1, 2+1 스티커", "Las pegatinas 1+1 y 2+1"),
      text: n("Korean convenience stores are full of deal stickers: 1+1 (buy one, get one free) and 2+1. You take things off the shelf yourself; if you bring only one 1+1 item, the clerk often says \"하나 더 가져오세요\" (grab another one). In the US it's \"BOGO\", in China 买一送一, in Spain 2x1.",
        "韩国便利店到处是优惠贴纸：1+1（买一送一）和2+1。东西自己从货架上拿；如果1+1商品只拿了一个，店员常会说\"하나 더 가져오세요\"（再拿一个吧）。在美国叫\"BOGO\"，在西班牙叫2x1。",
        "韓国のコンビニはセールのシールだらけ：1+1（1つ買うと1つ無料）や2+1。商品は自分で棚から取る。1+1の商品を1つしか持ってこないと、店員がよく「하나 더 가져오세요」（もう1つどうぞ）と言う。アメリカでは「BOGO」、中国では买一送一、スペインでは2x1。",
        "한국 편의점에는 행사 스티커가 가득해요: 1+1, 2+1. 물건은 직접 진열대에서 가져오고, 1+1 상품을 하나만 가져오면 직원이 \"하나 더 가져오세요\"라고 자주 말해요. 미국에서는 \"BOGO\", 중국에서는 买一送一, 스페인에서는 2x1이라고 해요.",
        "Las tiendas de conveniencia coreanas están llenas de pegatinas: 1+1 (compra uno y llévate otro gratis) y 2+1. Coges las cosas tú mismo del estante; si llevas solo uno de un producto 1+1, el dependiente suele decir «하나 더 가져오세요» (coja otro). En EE. UU. es «BOGO», en China 买一送一 y en España 2x1.") },
    { id: "kmart-bags", reviewed: false,
      title: n("Bags cost extra", "袋子要另外付钱", "袋は有料", "봉투는 유료예요", "La bolsa se paga"),
      text: n("In Korea, convenience-store bags aren't free: the clerk asks \"봉투 필요하세요?\" and a bag costs a little extra, so many people bring their own. Dalbit 24 in LA's Koreatown asks the same question, and here in Los Angeles a bag costs a few cents too (California charges for bags).",
        "在韩国，便利店的袋子不是免费的：店员会问\"봉투 필요하세요?\"，袋子要另外付一点钱，所以很多人自己带袋子。洛杉矶韩国城的月光24也会这么问，而且在洛杉矶袋子也要几美分（加州的袋子都收费）。",
        "韓国のコンビニでは袋は無料ではありません。店員が「봉투 필요하세요?」と聞き、袋は少し追加料金なので、マイバッグを持ってくる人が多いです。ロサンゼルスのコリアタウンにあるタルビッ24でも同じように聞かれ、ここロサンゼルスでも袋は数セントかかります（カリフォルニアでは袋が有料）。",
        "한국 편의점 봉투는 공짜가 아니에요. 직원이 \"봉투 필요하세요?\"라고 묻고 봉투값을 조금 더 내서, 장바구니를 가져오는 사람이 많아요. LA 코리아타운의 달빛24도 똑같이 묻고, 여기 로스앤젤레스에서도 봉투는 몇 센트 받아요 (캘리포니아는 봉투가 유료예요).",
        "En Corea, las bolsas de las tiendas de conveniencia no son gratis: el dependiente pregunta «봉투 필요하세요?» y cuesta un poco más, así que mucha gente lleva la suya. En Dalbit 24, en el Koreatown de Los Ángeles, te preguntan lo mismo, y aquí en Los Ángeles la bolsa también cuesta unos centavos (en California se cobran).") },
    { id: "kmart-ramyeon",
      title: n("Ramyeon at the window", "在窗边吃拉面", "窓際でラーメン", "창가에서 라면 먹기", "Ramyeon junto a la ventana"),
      text: n("Korean convenience stores have a hot-water dispenser and a microwave for customers. Peel the lid back halfway, fill the cup to the line inside, wait about three minutes, and eat standing at the window counter: students do it all the time. In Japan the clerk asks \"温めますか？\" and heats your bento for you; in Korea you usually heat it yourself.",
        "韩国便利店有给客人用的热水机和微波炉。把盖子撕开一半，加热水到杯子里的线，等大约三分钟，然后站在窗边的吧台吃：学生们经常这样。在日本，店员会问\"温めますか？\"并帮你热便当；在韩国一般自己热。",
        "韓国のコンビニには客が使えるお湯と電子レンジがある。ふたを半分はがし、カップの内側の線までお湯を入れて約3分待ち、窓際のカウンターで立って食べる：学生の定番。日本では店員が「温めますか？」と聞いて温めてくれるが、韓国では普通自分で温める。",
        "한국 편의점에는 손님용 온수기와 전자레인지가 있어요. 뚜껑을 반쯤 열고, 컵 안쪽 선까지 뜨거운 물을 붓고, 3분쯤 기다렸다가 창가 테이블에서 먹어요. 학생들이 자주 그래요. 일본에서는 점원이 \"温めますか？\"라고 묻고 도시락을 데워 주지만, 한국에서는 보통 직접 데워요.",
        "Las tiendas de conveniencia coreanas tienen agua caliente y microondas para los clientes. Abre la tapa hasta la mitad, llena el vaso hasta la línea de dentro, espera unos tres minutos y cómetelo de pie en la barra de la ventana: los estudiantes lo hacen siempre. En Japón el dependiente pregunta «温めますか？» y te calienta el bento; en Corea normalmente lo calientas tú.") },
    { id: "kmart-receipt",
      title: n("\"Shall I throw the receipt away?\"", "\"小票帮您扔掉吗？\"", "「レシート捨てましょうか？」", "\"영수증 버려 드릴까요?\"", "«¿Le tiro el tique?»"),
      text: n("Korean clerks often ask \"영수증 버려 드릴까요?\" (shall I throw away your receipt?), and most people say \"네, 버려 주세요\". If you want to check it, say \"영수증 주세요\". In the US you'll hear \"Do you want your receipt?\" or \"Receipt in the bag?\".",
        "韩国店员常问\"영수증 버려 드릴까요?\"（小票帮您扔掉吗？），多数人会说\"네, 버려 주세요\"。想核对的话就说\"영수증 주세요\"。在美国会听到\"Do you want your receipt?\"或\"Receipt in the bag?\"。",
        "韓国の店員はよく「영수증 버려 드릴까요?」（レシート捨てましょうか）と聞き、たいてい「네, 버려 주세요」と答える。確認したいなら「영수증 주세요」。アメリカでは「Do you want your receipt?」や「Receipt in the bag?」。",
        "한국 직원들은 \"영수증 버려 드릴까요?\"라고 자주 묻고, 대부분 \"네, 버려 주세요\"라고 해요. 확인하고 싶으면 \"영수증 주세요\"라고 하세요. 미국에서는 \"Do you want your receipt?\"나 \"Receipt in the bag?\"이라고 해요.",
        "Los dependientes coreanos suelen preguntar «영수증 버려 드릴까요?» (¿le tiro el tique?), y casi todos dicen «네, 버려 주세요». Si quieres revisarlo, di «영수증 주세요». En EE. UU. oirás «Do you want your receipt?» o «Receipt in the bag?».") },
  ],
  signs: [
    { kind: "board", bilingual: true, x: 1446, y: -686, z: 40, text: n("1+1 deals today!", "今日买一送一！", "本日1+1セール！", "오늘의 1+1 행사!", "¡Ofertas 1+1 hoy!") },
    { kind: "neon", bilingual: true, x: 1330, y: -686, z: 66, color: "#00d1d1", text: n("Open 24 hours", "24小时营业", "24時間営業", "24시간 영업", "Abierto 24 horas") },
  ],
};
