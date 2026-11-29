// Tacos El Colibrí: a Mexican taco truck parked at the corner of Main Street and Station Road, on the
// way to the gateway to K-Town.
//
// Place checklist
// 1. Communication unique to this place: ordering street food from a Mexican vendor: fillings (pastor,
//    asada, suadero), "con todo", how spicy the salsas are, "para aquí o para llevar". Spanish learners
//    meet Mexican Spanish (the rest of the town's Spanish follows Spain); everyone else hears natural
//    code-switching, a few Spanish words in their target language, and can tap them.
// 2. Real-life need or interest hook: both: taco trucks are an everyday part of US cities, and food
//    culture (regional differences like burritos) is an interest hook.
// 3. Multiplayer hook: a street stall where players meet and queue at the window, on the way to the
//    K-Town gateway; co-op tasks (ordering for a friend).
// 4. IP-safe: Tacos El Colibrí, Don Memo and the menu are fictional; no real brands or logos.
//    The decorations (papel picado, a hummingbird) are generic folk motifs.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

const p = n;
const TRUCK = { x: 1300, y: 404, w: 124, h: 42 };

export default {
  id: "tacotruck",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Tacos El Colibrí, a Mexican-owned family taco truck from Guadalajara, Mexico, parked on a corner of Main Street in Los Angeles, USA", culture: "Mexican street-taco customs in LA: order by the filling (al pastor, asada…), say 'con todo' for onion and cilantro, help yourself at the salsa bar, pay at the window, a tip jar on the counter; the menu keeps its Spanish names", menuLang: "es" },
  name: n("Tacos El Colibrí", "蜂鸟塔可餐车", "タコス・エル・コリブリ", "타코스 엘 콜리브리", "Tacos El Colibrí"),
  // "!all": the town-wide expressions (e.g. Spain's "vale") don't fit a Mexican vendor
  groups: ["food", "!all"],
  area: { x: 1290, y: 400, w: 150, h: 92 },
  building: null,
  // things drawn in town (public/js/isoTown.js → PROP_ART); solid ones block walking
  props: [{ art: "tacoTruck", ...TRUCK, solid: true }],
  interior: null,
  dialogue: { art: "tacotruck" },
  audio: { music: "town", ambience: "street", outdoor: true },
  handover: { kind: "food" },
  research: { tags: ["interest", "survival", "food", "regional-variety"] },
  characters: [
    {
      id: "taquero",
      order: 10,
      x: 1350,
      y: 424,
      color: "#e0533d",
      name: n("Taco Truck Owner", "塔可餐车老板", "タコス屋台の店主", "타코 트럭 사장님", "Taquero"),
      voice: { gender: "m", pitch: 0.9, rate: 1.0 },
      look: {
        look: { skin: "tan", hair: "short", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "white" }, bottom: { itemId: "trousers", color: "denim" }, hat: { itemId: "cap", color: "red" } },
        apron: "#e0533d",
      },
      // stands at the hatch, turns to the grill now and then (absolute map positions: the truck has no building)
      route: [[1350, 424, 8000], [1326, 420, 3000], [1350, 424, 6000], [1384, 420, 3000]],
      routeSpeed: 30,
      // Mexican Spanish for Spanish learners; a few Spanish words for everyone else (code-switching).
      speaking: {
        es: "You're from Guadalajara, Mexico, and you speak Mexican Spanish, NOT the Spanish of Spain. Your truck is in Los Angeles: customs are those of a Mexican taco truck in LA, and prices are in US dollars. Use usted with customers you don't know (or a friendly \"joven\"), and natural Mexican phrases: ¿qué le damos?, ¿con todo?, ¿para aquí o para llevar?, ¿algo más?, ahorita, ¡provecho! Say \"para aquí\" (never \"para tomar aquí\"), and never use Spain-only words like vale, coger or vosotros. Prices are in US dollars, as on your menu.",
        default: "You're from Guadalajara, Mexico. Speak the customer's language, but naturally mix in a few common Mexican Spanish words, the way you do with all your customers: ¡Buenas!, ¿con todo?, salsa verde / salsa roja, ¡provecho!, gracias, amigo / amiga. At most two or three Spanish words per reply, written in Spanish, with their meaning clear from context (explain them if asked).",
      },
      persona: {
        roleShort: "taco truck owner",
        displayName: n("Don Memo", "梅莫大叔", "メモさん", "메모 아저씨", "Don Memo"),
        role: "owner of Tacos El Colibrí, a family taco truck from Guadalajara, Mexico, parked on the corner of Main Street",
        personality: "Warm, joking and proud of his salsas. Loves telling people where each taco comes from and asking where they're from. Calls regulars by name and teases them gently about how much spice they can take.",
        scene: "You're at the hatch of your bright taco truck, with the grill and the trompo (the vertical spit for al pastor) behind you, and a row of salsas on the counter. People queue on the sidewalk.",
        opening: "[Someone walks up to the window of your taco truck.]",
        openingKnown: "[{name} walks up to your taco truck. You recognise them.]",
        knowledge: "You know about Mexican food and its regions: tacos al pastor (Mexico City, with pineapple), carne asada (grilled beef, big in the north), suadero, quesadillas (in Mexico City they don't always come with cheese, a famous joke), and burritos (flour tortillas, much more common in the US and northern Mexico than in Guadalajara or Mexico City, where tacos rule). You make burritos here because your US customers love them.",
        reference: {
          title: p("Menu", "菜单", "メニュー", "메뉴", "Menú"),
          items: [
            { label: p("Taco al pastor", "牧师塔可（al pastor）", "タコス・アル・パストール", "알 파스토르 타코", "Taco al pastor"), price: p("$3.50", "12元", "¥400", "3,500원", "25 pesos"), note: "marinated pork from the trompo, with pineapple; small corn tortillas" },
            { label: p("Taco de asada", "烤牛肉塔可（asada）", "タコス・デ・アサダ", "아사다 타코", "Taco de asada"), price: p("$3.75", "13元", "¥420", "3,800원", "28 pesos"), note: "grilled beef" },
            { label: p("Taco de suadero", "牛胸肉塔可（suadero）", "タコス・デ・スアデロ", "수아데로 타코", "Taco de suadero"), price: p("$3.50", "12元", "¥400", "3,500원", "25 pesos"), note: "slow-cooked beef, a Mexico City favourite" },
            { label: p("Quesadilla", "墨西哥奶酪饼", "ケサディーヤ", "케사디야", "Quesadilla"), price: p("$5.50", "18元", "¥600", "6,000원", "45 pesos"), note: "with cheese (in Mexico City, cheese is extra: a famous joke)" },
            { label: p("Burrito norteño", "北方风味卷饼", "ノルテーニョ・ブリトー", "북부식 부리토", "Burrito norteño"), price: p("$11", "35元", "¥1,200", "11,000원", "95 pesos"), note: "flour tortilla; a northern Mexico / US favourite" },
            { label: p("Elote", "墨西哥烤玉米", "エローテ", "엘로테", "Elote"), price: p("$4", "10元", "¥450", "4,000원", "30 pesos"), note: "corn on the cob with mayo, cheese, chili and lime" },
            { label: p("Agua de horchata / jamaica", "米浆饮 / 洛神花饮", "オルチャータ／ハマイカ", "오르차타 / 하마이카", "Agua de horchata / jamaica"), price: p("$3", "8元", "¥300", "3,000원", "25 pesos"), note: "rice-cinnamon drink, or hibiscus" },
          ],
        },
        freeChat: "There is no particular task: be a friendly taquero (recommend tacos, talk about the salsas and about Mexico, take an order if they want).",
      },
    },
  ],
  tasks: [
    {
      id: "taco-order",
      level: 1,
      goal: n("At the taco truck, order {order}.", "在塔可餐车点{order}。", "タコスの屋台で{order}を注文しよう。", "타코 트럭에서 {order} 주문하기.", "En el puesto de tacos, pide {order}."),
      hidden: "The customer wants {order}. Ask whether they want them con todo (with cilantro and onion) and for here or to go. The task is complete once they've ordered and you've handed the food over.",
      vars: {
        order: [
          n("two tacos al pastor", "两个牧师塔可（al pastor）", "タコス・アル・パストールを2つ", "알 파스토르 타코 두 개", "dos tacos al pastor"),
          n("three tacos de asada", "三个烤牛肉塔可（asada）", "タコス・デ・アサダを3つ", "아사다 타코 세 개", "tres tacos de asada"),
          n("a quesadilla and an horchata", "一个墨西哥奶酪饼和一杯米浆饮", "ケサディーヤとオルチャータ", "케사디야 하나와 오르차타 한 잔", "una quesadilla y un agua de horchata"),
        ],
      },
      complications: ["You've just run out of asada: suggest pastor or suadero instead."],
    },
    {
      id: "taco-spice",
      level: 2,
      goal: n("Order tacos and a drink at the taco truck. Ask which salsa is the spiciest, and get your tacos {how}.",
        "在塔可餐车点塔可和饮料。问问哪种莎莎酱最辣，并且要求{how}。",
        "タコスの屋台でタコスと飲み物を注文しよう。どのサルサが一番辛いか聞いて、{how}で頼もう。",
        "타코 트럭에서 타코와 음료를 주문하세요. 어떤 살사가 제일 매운지 물어보고, {how}로 달라고 하기.",
        "Pide tacos y una bebida en el puesto. Pregunta qué salsa pica más y pide los tacos {how}."),
      hidden: "The customer will order tacos and a drink, ask about the salsas (salsa verde is medium, salsa roja is the hottest), and want their tacos {how}. Complete once they've asked about the salsas, ordered with that change and you've handed the food over.",
      vars: {
        how: [
          n("without onion", "不要洋葱", "玉ねぎ抜き", "양파 빼고", "sin cebolla"),
          n("with only the mild salsa", "只加不辣的莎莎酱", "マイルドなサルサだけ", "순한 살사만 넣어서", "solo con la salsa suave"),
          n("con todo (with everything)", "con todo（全都要）", "コン・トド（全部のせ）", "콘 토도(전부 다 넣어서)", "con todo"),
        ],
      },
      complications: ["Today the salsa roja is extra hot: warn them with a smile.", "You're out of horchata: offer agua de jamaica instead."],
    },
    {
      id: "taco-burrito",
      level: 3,
      goal: n("Ask the taco truck owner whether he has burritos and why they're less common where he's from, then order something.",
        "问问塔可餐车老板有没有墨西哥卷饼，为什么在他的家乡没那么常见，然后点餐。",
        "タコス屋台の店主にブリトーがあるか、なぜ彼の地元ではあまり食べないのか聞いてから、何か注文しよう。",
        "타코 트럭 사장님께 부리토가 있는지, 왜 고향에서는 별로 안 먹는지 물어본 뒤 주문하세요.",
        "Pregúntale al taquero si tiene burritos y por qué no son tan comunes en su tierra; luego pide algo."),
      hidden: "The customer will ask about burritos. You do make a burrito norteño here, but explain that in Guadalajara and Mexico City people mostly eat tacos; burritos are more of a northern Mexico and US thing (flour tortillas). Complete once they've asked, understood your explanation and you've handed over what they ordered.",
      complications: ["If they order a quesadilla, joke about the Mexico City debate: does a quesadilla come with cheese?"],
    },
  ],
  items: [
    { id: "taco_pastor", effect: "full", art: { kind: "plate", food: "tacos", filling: "#d9622b" }, name: n("Tacos al pastor", "牧师塔可", "タコス・アル・パストール", "알 파스토르 타코", "Tacos al pastor") },
    { id: "taco_asada", effect: "full", art: { kind: "plate", food: "tacos", filling: "#7a4a2a" }, name: n("Tacos de asada", "烤牛肉塔可", "タコス・デ・アサダ", "아사다 타코", "Tacos de asada") },
    { id: "taco_suadero", effect: "full", art: { kind: "plate", food: "tacos", filling: "#9a5b3a" }, name: n("Tacos de suadero", "牛胸肉塔可", "タコス・デ・スアデロ", "수아데로 타코", "Tacos de suadero") },
    { id: "quesadilla", effect: "full", art: { kind: "plate", food: "quesadilla" }, name: n("Quesadilla", "墨西哥奶酪饼", "ケサディーヤ", "케사디야", "Quesadilla") },
    { id: "burrito", effect: "full", art: { kind: "plate", food: "burrito" }, name: n("Burrito norteño", "北方风味卷饼", "ノルテーニョ・ブリトー", "북부식 부리토", "Burrito norteño") },
    { id: "elote", effect: "fire", art: { kind: "plate", food: "elote" }, name: n("Elote", "墨西哥烤玉米", "エローテ", "엘로테", "Elote") },
    { id: "horchata", effect: "sweet", art: { kind: "glass", liquid: "#efe3c8" }, name: n("Agua de horchata", "米浆饮", "オルチャータ", "오르차타", "Agua de horchata") },
    { id: "jamaica", effect: "sparkle", art: { kind: "glass", liquid: "#a3183a" }, name: n("Agua de jamaica", "洛神花饮", "ハマイカ（ハイビスカス水）", "하마이카 (히비스커스 음료)", "Agua de jamaica") },
  ],
  expressions: [
    { id: "es-mx-contodo", lang: "es", text: "¿con todo?", match: ["con todo"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("with everything (cilantro and onion)?", "全都加吗？（香菜和洋葱）", "全部のせ？（パクチーと玉ねぎ）", "다 넣어 드려요? (고수와 양파)", ""),
      note: n("At a Mexican taco stand, \"con todo\" means with cilantro and onion. Answer \"con todo\" or \"sin cebolla\".", "墨西哥塔可摊的 \"con todo\" 指加香菜和洋葱。可以回答 \"con todo\" 或 \"sin cebolla\"（不要洋葱）。", "メキシコのタコス屋で \"con todo\" はパクチーと玉ねぎ入りのこと。\"con todo\" か \"sin cebolla\"（玉ねぎ抜き）と答えよう。", "멕시코 타코 가게에서 \"con todo\"는 고수와 양파를 넣는다는 뜻이에요. \"con todo\"나 \"sin cebolla\"(양파 빼고)라고 답하면 돼요.", "") },
    { id: "es-mx-paraaqui", lang: "es", text: "para aquí", match: ["para aquí", "pa' aquí", "pa aquí"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("for here (eating here)", "在这儿吃", "ここで食べる", "여기서 먹기", ""),
      note: n("Mexico: \"¿para aquí o para llevar?\". In Spain you'd hear \"para tomar aquí\".", "墨西哥说 \"¿para aquí o para llevar?\"；在西班牙常说 \"para tomar aquí\"。", "メキシコでは \"¿para aquí o para llevar?\"。スペインでは \"para tomar aquí\" と言う。", "멕시코에서는 \"¿para aquí o para llevar?\"라고 해요. 스페인에서는 \"para tomar aquí\"라고 하죠.", "") },
    { id: "es-mx-quelevamos", lang: "es", text: "¿Qué le damos?", match: ["qué le damos", "que le damos", "qué va a llevar", "que va a llevar", "qué le doy", "que le doy"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("what can I get you?", "您要点什么？", "何にしますか", "뭘 드릴까요?", ""),
      note: n("Typical of Mexican street stands; polite (usted) but warm.", "墨西哥街头小摊的典型说法，用 usted，礼貌又亲切。", "メキシコの屋台らしい言い方。usted を使った丁寧で温かい表現。", "멕시코 노점에서 흔히 쓰는 말이에요. usted를 써서 공손하지만 따뜻해요.", "") },
    { id: "es-mx-provecho", lang: "es", text: "¡Provecho!", match: ["provecho", "buen provecho"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("enjoy your meal!", "慢慢吃！", "召し上がれ！", "맛있게 드세요!", ""),
      note: n("In Mexico people say it even to strangers who are eating nearby.", "在墨西哥，甚至会对旁边正在吃饭的陌生人说。", "メキシコでは近くで食べている知らない人にも言う。", "멕시코에서는 옆에서 식사하는 모르는 사람에게도 말해요.", "") },
    { id: "es-mx-pica", lang: "es", text: "¿pica?", match: ["pica mucho", "pica poquito", "pica"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("is it spicy?", "辣吗？", "辛い？", "매워요?", ""),
      note: n("\"Pica poquito\" (just a little) can still be very hot: ask before you pour the salsa!", "\"Pica poquito\"（一点点辣）也可能很辣，倒莎莎酱前先问问！", "\"Pica poquito\"（ちょっとだけ辛い）でもかなり辛いことも。かける前に聞こう！", "\"Pica poquito\"(조금 매워요)라고 해도 꽤 매울 수 있어요. 살사 뿌리기 전에 물어보세요!", "") },
    { id: "es-mx-ahorita", lang: "es", text: "ahorita", register: "casual", minLevel: 3, reviewed: false,
      meaning: n("right now / in a little while", "马上／待会儿", "今すぐ／そのうち", "지금 바로 / 조금 있다가", ""),
      note: n("Very Mexican and famously flexible: it can mean \"right now\" or \"later\"; context tells you which.", "非常墨西哥的词，出了名地灵活：可以是“马上”，也可以是“待会儿”，要看语境。", "とてもメキシコらしい言葉。「今すぐ」にも「あとで」にもなる。文脈で判断しよう。", "아주 멕시코다운 말로, \"지금 바로\"도 되고 \"나중에\"도 돼요. 문맥으로 판단하세요.", "") },
  ],
  cultureTips: [
    { id: "taco-truck", firstVisit: true,
      title: n("Ordering at a taco truck", "在塔可餐车点餐", "タコスの屋台での注文", "타코 트럭에서 주문하기", "Pedir en un puesto de tacos"),
      text: n("Taco trucks are everywhere in US cities. You order and pay at the window (some are cash only). Tacos come on small corn tortillas; \"con todo\" means with cilantro and onion, and the salsas are on the side: ask \"¿pica?\" (is it spicy?) before you pour.",
        "塔可餐车在美国城市里随处可见。在窗口点单付款（有的只收现金）。塔可用小小的玉米饼；\"con todo\" 是加香菜和洋葱，莎莎酱自己加：倒之前问一句 \"¿pica?\"（辣吗？）。",
        "アメリカの街ではタコスの屋台（トラック）がどこにでもあります。窓口で注文・支払い（現金のみの店も）。タコスは小さなトウモロコシのトルティーヤ。\"con todo\" はパクチーと玉ねぎ入り。サルサは自分でかけるので、先に \"¿pica?\"（辛い？）と聞こう。",
        "미국 도시에는 타코 트럭이 어디에나 있어요. 창구에서 주문하고 계산해요 (현금만 받는 곳도 있어요). 타코는 작은 옥수수 토르티야에 나오고, \"con todo\"는 고수와 양파를 넣는다는 뜻이에요. 살사는 직접 뿌리니까 먼저 \"¿pica?\"(매워요?)라고 물어보세요.",
        "En las ciudades de EE. UU. hay puestos de tacos por todas partes. Pides y pagas en la ventanilla (algunos solo aceptan efectivo). Los tacos van en tortillas de maíz pequeñas; \"con todo\" es con cilantro y cebolla, y las salsas te las pones tú: pregunta \"¿pica?\" antes.") },
    { id: "burritos",
      title: n("Burritos: a northern and US favourite", "墨西哥卷饼：北方和美国的最爱", "ブリトーは北部とアメリカの定番", "부리토는 북부와 미국의 인기 메뉴", "El burrito: favorito del norte y de EE. UU."),
      text: n("Burritos (in big flour tortillas) are far more common in the US and northern Mexico than in Mexico City or Guadalajara, where tacos are everyday food. Ask for one in central Mexico and you may get a puzzled look.",
        "墨西哥卷饼（用大张面粉饼）在美国和墨西哥北部比在墨西哥城或瓜达拉哈拉常见得多，那里人们日常吃的是塔可。在墨西哥中部点卷饼，对方可能会一脸疑惑。",
        "大きな小麦粉のトルティーヤで包むブリトーは、メキシコシティやグアダラハラよりアメリカやメキシコ北部でずっと一般的。中部ではタコスが日常食で、ブリトーを頼むと不思議な顔をされるかも。",
        "큰 밀가루 토르티야로 싸는 부리토는 멕시코시티나 과달라하라보다 미국과 멕시코 북부에서 훨씬 흔해요. 멕시코 중부에서는 타코가 일상 음식이라, 부리토를 찾으면 의아해할 수도 있어요.",
        "El burrito (con tortilla grande de harina) es mucho más común en EE. UU. y el norte de México que en la Ciudad de México o Guadalajara, donde lo de diario son los tacos. Si lo pides en el centro del país, igual te miran raro.") },
    { id: "mexican-spanish",
      title: n("Mexican Spanish vs Spain's Spanish", "墨西哥西语和西班牙西语", "メキシコとスペインのスペイン語", "멕시코 스페인어와 스페인 스페인어", "Español de México y de España"),
      text: n("Don Memo speaks Mexican Spanish: \"para aquí\" instead of Spain's \"para tomar aquí\", \"ahorita\", usted with strangers, and no \"vale\". Both are correct: they're regional, like British and American English.",
        "梅莫大叔说的是墨西哥西班牙语：说 \"para aquí\" 而不是西班牙的 \"para tomar aquí\"，常说 \"ahorita\"，对陌生人用 usted，也不说 \"vale\"。两种都对，只是地区不同，就像英式和美式英语。",
        "メモさんはメキシコのスペイン語を話します。スペインの \"para tomar aquí\" ではなく \"para aquí\"、\"ahorita\"、知らない人には usted、\"vale\" は使いません。どちらも正しく、イギリス英語とアメリカ英語のような地域差です。",
        "메모 아저씨는 멕시코 스페인어를 써요. 스페인의 \"para tomar aquí\" 대신 \"para aquí\", \"ahorita\", 모르는 사람에게는 usted를 쓰고 \"vale\"는 안 써요. 둘 다 맞는 말이고, 영국 영어와 미국 영어처럼 지역 차이예요.",
        "Don Memo habla español de México: \"para aquí\" en vez de \"para tomar aquí\", \"ahorita\", usted con desconocidos y nada de \"vale\". Las dos formas son correctas: son variedades regionales.") },
  ],
  signs: [
    { kind: "sign", x: 1362, y: 446, z: 96, text: n("TACOS · El Colibrí", "塔可 · 蜂鸟", "タコス・エル・コリブリ", "타코 · 엘 콜리브리", "TACOS · El Colibrí") },
    // (the menu keeps its Spanish names and US-dollar prices for everyone; your target language's reading goes under it)
    { kind: "chalk", x: 1290, y: 470, z: 16, original: "Tacos al pastor $3.50 · Elote $4 · Horchata $3", originalLang: "es",
      text: n("al pastor pork tacos · grilled corn · rice drink", "牧师塔可 · 烤玉米 · 米浆饮", "タコス・アル・パストール · エローテ · オルチャータ", "알 파스토르 타코 · 엘로테 · 오르차타", "Tacos al pastor · Elote · Horchata") },
  ],
};
