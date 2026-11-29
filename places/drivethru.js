// Maple Drive Coffee: a drive-through (fictional American coffee chain), south of the Town Square.
//
// Place checklist
// 1. Communication unique to this place: ordering through a speaker box without seeing the person,
//    with crackly audio (from Intermediate) and a queue behind you, so asking for repetition and
//    checking the order back become the real skills; then paying and checking the order at the window.
//    Also the built-in misunderstanding: many US drive-throughs won't serve you on foot.
// 2. Real-life need or interest hook: real-life need (newcomers to the US meet drive-throughs early
//    and find them stressful).
// 3. Multiplayer hook: players queue in the same lane in their own cars, one behind the other, and
//    hear each other's orders; co-op tasks (ordering for a friend).
// 4. IP-safe: Maple Drive Coffee and its menu are fictional; no real chain names, logos or slogans.
//
// Format: see places/README.md. The drive-through logic (car, speaker, window) is in
// server/driveThru.js and public/js/ui/driveThru.js; the geometry is `drive` below.
import { n } from "./_kit.js";

const p = n;
const LOT = { x: 1330, y: 1322, w: 560, h: 232 };

export default {
  id: "drivethru",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Maple Drive Coffee, a drive-through coffee chain in Los Angeles, USA", culture: "American drive-through customs: order at the speaker box, pay and pick up at the window, quick and polite, prices in US dollars", menuLang: "en" },
  name: n("Maple Drive Coffee", "枫叶车道咖啡", "メープル・ドライブ・コーヒー", "메이플 드라이브 커피", "Maple Drive Coffee"),
  groups: ["shop"],
  // the whole lot counts as this place (for sounds, research and "where am I")
  area: LOT,
  // A closed kiosk (door: 0) with the pickup window in the middle of its south wall.
  building: {
    x: 1500, y: 1330, w: 180, h: 100, door: 0, doorSide: "south",
    counter: { dx: 50, dy: 60, w: 80, h: 14 },
    floor: "#efe6da", wall: "#2f6d5b", accent: "#f2b84b", sign: "🚗",
    style: { wall: "#f3efe4", trim: "#2f6d5b", roof: "#f2b84b", awning: ["#2f6d5b", "#fff6e0"] },
    decor: false, // no flower beds or OPEN sign in front (that's the lane)
  },
  interior: { art: "drivethru", floor: "tiles" },
  dialogue: { art: "drivethru" },
  audio: { music: "town", ambience: "drivethru", outdoor: true },
  // misorders: what a crackly speaker order or a window mix-up may turn into
  handover: { kind: "food", misorders: ["dt_cold_brew", "dt_hot_chocolate", "dt_glazed_donut", "cup_of_ice", "hot_water"] },
  research: { tags: ["survival", "drive-through"] },
  // Where things are (map px). The car stays inside the lot; the lane runs east → west.
  drive: {
    lot: LOT,
    lane: { x: 1340, y: 1452, w: 540, h: 96 },
    parking: [{ x: 1838, y: 1352 }, { x: 1838, y: 1408 }],
    speaker: { x: 1762, y: 1488, r: 48 },
    window: { x: 1590, y: 1476, r: 50 },
    menu: { x: 1800, y: 1440 },
    carSpeed: 250,
  },
  characters: [
    {
      id: "drivethru",
      order: 9,
      x: 1590,
      y: 1376,
      color: "#2f6d5b",
      // Only reached through the speaker box or the window (public/js/ui/driveThru.js), not by walking up.
      stations: true,
      // moves between the pickup window and the espresso machine (dx, dy in the kiosk, wait ms)
      route: [[90, 46, 8000], [52, 36, 3000], [90, 46, 6000], [128, 38, 2500]],
      name: n("Drive-through crew", "得来速店员", "ドライブスルーの店員", "드라이브 스루 직원", "Empleado del autoservicio"),
      voice: { gender: "m", pitch: 1.05, rate: 1.12 },
      look: {
        look: { skin: "brown", hair: "short", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "mint" }, bottom: { itemId: "trousers", color: "black" }, hat: { itemId: "cap", color: "blue" } },
        apron: "#2f6d5b",
      },
      persona: {
        roleShort: "drive-through crew member",
        displayName: n("Jordan", "乔丹", "ジョーダン", "조던", "Jordan"),
        role: "crew member at Maple Drive Coffee, a busy drive-through coffee chain, working the headset and the pickup window",
        personality: "Fast, upbeat and efficient, uses quick service phrases and talks a little too fast during the morning rush. Friendly and patient when asked to repeat, and always reads the order back.",
        scene: "You wear a headset in the drive-through kiosk. Customers order through the speaker box next to the menu board, then pull forward to your window to pay and pick up. There's usually a line of cars.",
        opening: "[A car pulls up to the speaker box.]",
        openingKnown: "[{name}'s car pulls up to the speaker box. You recognise the voice.]",
        reference: {
          title: p("Menu board", "菜单牌", "メニューボード", "메뉴판", "Panel del menú"),
          items: [
            { label: p("Drip coffee", "滴滤咖啡", "ドリップコーヒー", "드립 커피", "Café de filtro"), price: p("$2.75", "15元", "¥300", "3,500원", "1,80 €"), note: "hot; small / medium / large (+50¢ per size up); cream and sugar on request" },
            { label: p("Caramel latte", "焦糖拿铁", "キャラメルラテ", "캐러멜 라테", "Latte de caramelo"), price: p("$4.95", "28元", "¥520", "5,500원", "3,50 €"), note: "hot or iced; whole, oat or almond milk; extra shot +75¢" },
            { label: p("Iced coffee", "冰咖啡", "アイスコーヒー", "아이스 커피", "Café con hielo"), price: p("$3.45", "20元", "¥380", "4,000원", "2,50 €"), note: "sweetened or unsweetened; light ice possible" },
            { label: p("Cold brew", "冷萃咖啡", "コールドブリュー", "콜드브루", "Cold brew"), price: p("$4.25", "26元", "¥450", "4,800원", "3,00 €"), note: "strong; with or without vanilla cream" },
            { label: p("Hot chocolate", "热巧克力", "ホットチョコレート", "핫초코", "Chocolate caliente"), price: p("$3.25", "18元", "¥380", "4,000원", "2,50 €"), note: "whipped cream optional" },
            { label: p("Breakfast sandwich", "早餐三明治", "ブレックファストサンド", "브렉퍼스트 샌드위치", "Sándwich de desayuno"), price: p("$4.50", "18元", "¥400", "4,500원", "3,50 €"), note: "egg and cheese, with bacon or veggie; on a bagel or a muffin" },
            { label: p("Hash browns", "薯饼", "ハッシュポテト", "해시브라운", "Patatas hash brown"), price: p("$1.95", "9元", "¥200", "2,000원", "1,50 €"), note: "" },
            { label: p("Glazed donut", "糖霜甜甜圈", "グレーズドドーナツ", "글레이즈드 도넛", "Dónut glaseado"), price: p("$1.75", "8元", "¥180", "1,800원", "1,30 €"), note: "" },
          ],
        },
        freeChat: "There is no particular task: take their drive-through order quickly and kindly (at the speaker), or take payment and hand it over (at the window).",
      },
    },
  ],
  tasks: [
    {
      id: "dt-order",
      level: 1,
      goal: n("Get a {drink} from the Maple Drive Coffee drive-through: borrow a car, order at the speaker box, then pick it up at the window.",
        "去枫叶车道咖啡的得来速买一杯{drink}：先借一辆车，在点餐话筒处点单，再到窗口取。",
        "メープル・ドライブ・コーヒーのドライブスルーで{drink}を買おう：車を借りて、スピーカーで注文し、窓口で受け取る。",
        "메이플 드라이브 커피 드라이브 스루에서 {drink} 사기: 차를 빌려서 스피커에서 주문하고 창구에서 받기.",
        "Consigue {drink} en el autoservicio de Maple Drive Coffee: coge un coche, pide por el altavoz y recógelo en la ventanilla."),
      hidden: "The customer wants a {drink}. At the speaker: take the order, read it back, tell them the total and to pull forward to the window. At the window: take payment and hand it over. The task is complete only when you hand the drink over at the window.",
      vars: {
        drink: [
          n("drip coffee", "滴滤咖啡", "ドリップコーヒー", "드립 커피", "un café de filtro"),
          n("iced coffee", "冰咖啡", "アイスコーヒー", "아이스 커피", "un café con hielo"),
          n("hot chocolate", "热巧克力", "ホットチョコレート", "핫초코", "un chocolate caliente"),
        ],
      },
      complications: [
        "At the speaker, ask what size they'd like before anything else.",
        "At the window, ask whether they'd like the receipt in the bag.",
      ],
    },
    {
      id: "dt-custom",
      level: 2,
      goal: n("At the drive-through, order a {drink} with {mod} and a {food}. Make sure you get exactly that at the window.",
        "在得来速点一杯{drink}（{mod}）和一份{food}。到窗口时确认拿到的完全正确。",
        "ドライブスルーで{drink}（{mod}）と{food}を注文しよう。窓口で注文どおりか確かめて。",
        "드라이브 스루에서 {drink}({mod})와 {food}를 주문하세요. 창구에서 주문대로 나왔는지 확인하기.",
        "En el autoservicio, pide {drink} con {mod} y {food}. Comprueba en la ventanilla que te dan justo eso."),
      hidden: "The customer wants a {drink} with {mod}, and a {food}. At the speaker: take the order, read it back, give the total and ask them to pull forward. At the window: take payment and hand it over. Complete only when the right order is handed over at the window.",
      vars: {
        drink: [
          n("caramel latte", "焦糖拿铁", "キャラメルラテ", "캐러멜 라테", "un latte de caramelo"),
          n("cold brew", "冷萃咖啡", "コールドブリュー", "콜드브루", "un cold brew"),
          n("large iced coffee", "大杯冰咖啡", "Lサイズのアイスコーヒー", "라지 사이즈 아이스 커피", "un café con hielo grande"),
        ],
        mod: [
          n("oat milk", "燕麦奶", "オーツミルク", "귀리 우유", "leche de avena"),
          n("an extra shot", "加一份浓缩", "ショット追加", "샷 추가", "un chupito extra de café"),
          n("light ice", "少冰", "氷少なめ", "얼음 적게", "poco hielo"),
        ],
        food: [
          n("breakfast sandwich on a bagel", "贝果早餐三明治", "ベーグルのブレックファストサンド", "베이글 브렉퍼스트 샌드위치", "un sándwich de desayuno en bagel"),
          n("hash browns", "薯饼", "ハッシュポテト", "해시브라운", "unas patatas hash brown"),
          n("glazed donut", "糖霜甜甜圈", "グレーズドドーナツ", "글레이즈드 도넛", "un dónut glaseado"),
        ],
      },
      complications: [
        "You've just run out of {food}: tell them at the speaker and suggest something else.",
        "Today's deal: any drink plus a glazed donut for one dollar more. Offer it once.",
        "At the speaker you didn't catch the milk: ask again.",
      ],
    },
    {
      id: "dt-group",
      level: 3,
      goal: n("Order for your friends at the drive-through: {order}. Check the order and the total at the window.",
        "在得来速帮朋友们点单：{order}。到窗口时核对餐点和总价。",
        "ドライブスルーで友だちの分も注文しよう：{order}。窓口で注文内容と合計を確認して。",
        "드라이브 스루에서 친구들 것까지 주문하세요: {order}. 창구에서 주문 내용과 합계를 확인하기.",
        "Pide para tus amigos en el autoservicio: {order}. Comprueba el pedido y el total en la ventanilla."),
      hidden: "The customer is ordering for a group: {order}. At the speaker: take the whole order, read it back, give the total and ask them to pull forward. At the window: take payment and hand it over. Complete only when the whole order is handed over at the window and they've checked it.",
      vars: {
        order: [
          n("two medium drip coffees (one with cream), a cold brew and two donuts", "两杯中杯滴滤咖啡（一杯加奶油）、一杯冷萃和两个甜甜圈", "Mサイズのドリップコーヒー2つ（1つはクリーム入り）、コールドブリュー1つ、ドーナツ2つ", "미디엄 드립 커피 두 잔(한 잔은 크림 추가), 콜드브루 한 잔, 도넛 두 개", "dos cafés de filtro medianos (uno con nata), un cold brew y dos dónuts"),
          n("an iced caramel latte with almond milk, a hot chocolate without whipped cream and a veggie breakfast sandwich", "一杯杏仁奶冰焦糖拿铁、一杯不加奶油的热巧克力和一份素早餐三明治", "アーモンドミルクのアイスキャラメルラテ、ホイップなしのホットチョコレート、ベジのブレックファストサンド", "아몬드 우유 아이스 캐러멜 라테, 휘핑크림 뺀 핫초코, 베지 브렉퍼스트 샌드위치", "un latte de caramelo con hielo y leche de almendra, un chocolate sin nata y un sándwich de desayuno vegetal"),
        ],
      },
      complications: [
        "At the window you charge for one item too many by mistake; fix it if they notice.",
        "One item is sold out: say so at the speaker and offer an alternative.",
        "The coffee machine is slow: at the window, apologise and ask them to wait a moment right there, then hand everything over.",
      ],
    },
  ],
  items: [
    { id: "dt_drip_coffee", effect: "speed", art: { kind: "togo", sleeve: "#2f6d5b" }, name: n("Drip coffee (to go)", "外带滴滤咖啡", "ドリップコーヒー（テイクアウト）", "드립 커피 (테이크아웃)", "Café de filtro para llevar") },
    { id: "dt_caramel_latte", effect: "speed", art: { kind: "togo", sleeve: "#d9a05b" }, name: n("Caramel latte (to go)", "外带焦糖拿铁", "キャラメルラテ（テイクアウト）", "캐러멜 라테 (테이크아웃)", "Latte de caramelo para llevar") },
    { id: "dt_iced_coffee", effect: "speed", art: { kind: "iced", liquid: "#6b4a32", milk: true }, name: n("Iced coffee", "冰咖啡", "アイスコーヒー", "아이스 커피", "Café con hielo") },
    { id: "dt_cold_brew", effect: "speed", art: { kind: "iced", liquid: "#3b2418" }, name: n("Cold brew", "冷萃咖啡", "コールドブリュー", "콜드브루", "Cold brew") },
    { id: "dt_hot_chocolate", effect: "sweet", art: { kind: "togo", sleeve: "#b5706a" }, name: n("Hot chocolate (to go)", "外带热巧克力", "ホットチョコレート（テイクアウト）", "핫초코 (테이크아웃)", "Chocolate caliente para llevar") },
    { id: "dt_breakfast_sandwich", effect: "full", art: { kind: "bag", sticker: "#f2b84b" }, name: n("Breakfast sandwich (in a bag)", "早餐三明治（纸袋装）", "ブレックファストサンド（袋入り）", "브렉퍼스트 샌드위치 (봉투)", "Sándwich de desayuno (en bolsa)") },
    { id: "dt_hash_browns", effect: "full", art: { kind: "bag", sticker: "#e8852e" }, name: n("Hash browns (in a bag)", "薯饼（纸袋装）", "ハッシュポテト（袋入り）", "해시브라운 (봉투)", "Hash browns (en bolsa)") },
    { id: "dt_glazed_donut", effect: "sweet", art: { kind: "bag", sticker: "#f4a6c0" }, name: n("Glazed donut (in a bag)", "糖霜甜甜圈（纸袋装）", "グレーズドドーナツ（袋入り）", "글레이즈드 도넛 (봉투)", "Dónut glaseado (en bolsa)") },
  ],
  expressions: [
    { id: "en-canIget", lang: "en", places: ["drivethru", "cafe"], text: "Can I get…", match: ["can i get", "could i get"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("the usual way to order", "点单的常用说法（我要……）", "注文するときの定番の言い方", "주문할 때 흔히 쓰는 말", "la forma habitual de pedir"),
      note: n("", "美国人点单时很少说 \"I want\"，常说 \"Can I get a medium latte?\"。", "アメリカでは \"I want\" よりも \"Can I get a medium latte?\" のように言うのが普通。", "미국에서는 \"I want\"보다 \"Can I get a medium latte?\"처럼 말하는 게 자연스러워요.", "En EE. UU. casi nadie dice \"I want\": se dice \"Can I get a medium latte?\".") },
    { id: "en-thatllbe", lang: "en", text: "That'll be…", match: ["that'll be", "that will be", "that'd be"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("the total is…", "一共……（告诉你总价）", "お会計は〜です", "~입니다 (총액)", "son… (el total)"),
      note: n("", "店员报总价：\"That'll be $6.20 at the window.\"", "合計を伝える言い方：\"That'll be $6.20 at the window.\"", "총액을 알려 줄 때: \"That'll be $6.20 at the window.\"", "Así te dicen el total: \"That'll be $6.20 at the window.\"") },
    { id: "en-pullup", lang: "en", text: "pull up to the window", match: ["pull up to the", "pull forward", "pull around", "pull ahead"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("drive forward to the window", "把车开到窗口", "窓口まで車を進めて", "창구까지 차를 앞으로 빼 주세요", "avanza con el coche hasta la ventanilla"),
      note: n("", "点完单后会听到 \"Please pull up to the window\" 或 \"Pull forward\"：往前开到取餐窗口。", "注文が終わると \"Please pull up to the window\" や \"Pull forward\" と言われる：窓口まで進もう。", "주문이 끝나면 \"Please pull up to the window\"나 \"Pull forward\"라고 해요: 창구까지 가면 돼요.", "Al terminar te dicen \"Please pull up to the window\" o \"Pull forward\": avanza hasta la ventanilla.") },
    { id: "en-willthatbeall", lang: "en", text: "Will that be all?", match: ["will that be all", "is that everything", "will that complete your order", "is that it for you"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("anything else? / is that everything?", "就这些吗？", "以上でよろしいですか", "이게 다예요?", "¿algo más? / ¿eso es todo?"),
      note: n("", "回答 \"That's it, thanks!\" 或 \"Yes, that's all.\" 就可以。", "\"That's it, thanks!\" や \"Yes, that's all.\" と答えればOK。", "\"That's it, thanks!\"나 \"Yes, that's all.\"라고 하면 돼요.", "Puedes contestar \"That's it, thanks!\" o \"Yes, that's all.\"") },
    { id: "en-getstarted", lang: "en", text: "What can I get started for you?", match: ["get started for you", "what can i get started", "what can i get for you"], register: "service", minLevel: 3, reviewed: false,
      meaning: n("what would you like to order?", "您想点什么？", "ご注文は何にしますか", "무엇을 주문하시겠어요?", "¿qué te pongo?"),
      note: n("", "饮品店常见的开场白，不需要回答 \"start\"，直接点单就行。", "ドリンク店でよく聞く最初の一言。そのまま注文すればいい。", "음료 매장에서 흔히 듣는 첫마디예요. 바로 주문하면 돼요.", "Saludo típico en cafeterías; contesta directamente con tu pedido.") },
    { id: "zh-quchuang", lang: "zh", text: "请到取餐窗口", match: ["请到取餐窗口", "到取餐窗口", "请往前开"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("please go to the pickup window", "", "受け取り窓口へどうぞ", "픽업 창구로 가세요", "pase a la ventanilla de recogida"),
      note: n("Heard at drive-throughs after you order: drive on to the window to pay and collect.", "", "注文のあとに言われる。窓口まで進んで支払い・受け取り。", "주문 후에 듣는 말: 창구로 가서 계산하고 받아요.", "Te lo dicen después de pedir: avanza a la ventanilla para pagar y recoger.") },
    { id: "ja-omachikudasai", lang: "ja", text: "窓口へお進みください", match: ["窓口へお進み", "窓口までお進み", "前へお進み"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("please drive on to the window", "请往前开到窗口", "", "창구로 이동해 주세요", "avance hasta la ventanilla"),
      note: n("Polite service Japanese used at drive-throughs after you order.", "日本得来速点完单后常听到的礼貌说法。", "", "주문 후 드라이브 스루에서 듣는 정중한 표현.", "Japonés de atención al cliente, después de pedir.") },
    { id: "ko-apeuro", lang: "ko", text: "앞으로 이동해 주세요", match: ["앞으로 이동해 주세요", "앞으로 이동해주세요", "창구로 이동해"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("please move forward (to the window)", "请往前开（到窗口）", "前へお進みください", "", "avance (hasta la ventanilla)"),
      note: n("What the drive-through crew says after you order.", "点完单后店员会这样说。", "注文後に店員が言う言葉。", "", "Lo que dice el personal después de pedir.") },
    { id: "es-ventanilla", lang: "es", text: "pase a la ventanilla", match: ["pase a la ventanilla", "pase a la siguiente ventanilla", "avance a la ventanilla"], register: "service", minLevel: 2, reviewed: false,
      meaning: n("drive on to the window", "请到窗口", "窓口へお進みください", "창구로 가세요", ""),
      note: n("Heard after ordering at a drive-through in Spain.", "在西班牙的得来速点完单后会听到。", "スペインのドライブスルーで注文後に言われる。", "스페인 드라이브 스루에서 주문 후에 듣는 말.", "") },
  ],
  cultureTips: [
    { id: "no-walkups",
      title: n("Cars only at the drive-through", "得来速只服务开车的人", "ドライブスルーは車だけ", "드라이브 스루는 차만 돼요", "El autoservicio es solo para coches"),
      text: n("Many US drive-throughs don't serve people on foot: the lane is only for cars, for safety and because the window and payment are set up for drivers. On foot, go inside or order in an app. Here, borrow a car from the parking spot.",
        "美国很多得来速不服务步行的人：车道只给车走，一是为了安全，二是窗口和付款都是按开车的人设计的。走路的话就进店或用手机点单。在这里，可以去停车位借一辆车。",
        "アメリカの多くのドライブスルーは歩きの人には対応しません。安全のためと、窓口や支払いが車向けに作られているからです。歩きなら店内やアプリで注文を。ここでは駐車スペースの車を借りられます。",
        "미국의 많은 드라이브 스루는 걸어온 사람을 받지 않아요. 안전 때문이기도 하고, 창구와 결제가 운전자에 맞춰져 있기 때문이에요. 걸어왔다면 매장 안이나 앱으로 주문하세요. 여기서는 주차 자리에서 차를 빌릴 수 있어요.",
        "Muchos autoservicios de EE. UU. no atienden a peatones: el carril es solo para coches, por seguridad y porque la ventanilla y el pago están pensados para conductores. A pie, entra en el local o pide por la app. Aquí puedes coger un coche del aparcamiento.") },
    { id: "speaker-window",
      title: n("Order at the speaker, pay at the window", "在话筒点单，到窗口付款", "スピーカーで注文、窓口で支払い", "스피커에서 주문, 창구에서 계산", "Pide por el altavoz, paga en la ventanilla"),
      text: n("You order at the speaker box next to the menu board, then pull forward to the window to pay and pick up. The speaker can be hard to hear: \"Sorry, could you repeat that?\" is completely normal. Nobody asks \"for here or to go?\": everything is to go.",
        "在菜单牌旁边的话筒点单，然后往前开到窗口付款取餐。话筒的声音常常听不清，说 \"Sorry, could you repeat that?\" 完全正常。这里不会问 \"for here or to go?\"，因为都是外带。",
        "メニューボード横のスピーカーで注文し、窓口まで進んで支払い・受け取り。スピーカーは聞き取りにくいことも多く、\"Sorry, could you repeat that?\" と聞き返すのはごく普通。「店内かお持ち帰りか」は聞かれません：全部持ち帰りです。",
        "메뉴판 옆 스피커에서 주문하고, 창구로 가서 계산하고 받아요. 스피커는 잘 안 들릴 때가 많아서 \"Sorry, could you repeat that?\"라고 다시 묻는 건 아주 자연스러워요. \"드시고 가세요?\"는 묻지 않아요: 전부 포장이에요.",
        "Pides por el altavoz junto al panel del menú y luego avanzas a la ventanilla para pagar y recoger. El altavoz a veces se oye mal: decir \"Sorry, could you repeat that?\" es totalmente normal. Nadie pregunta \"¿para tomar aquí o para llevar?\": todo es para llevar.") },
  ],
  signs: [
    { kind: "board", x: 1840, y: 1420, z: 44, text: n("MENU · Drip coffee $2.75", "菜单 · 滴滤咖啡 $2.75", "メニュー・ドリップコーヒー $2.75", "메뉴 · 드립 커피 $2.75", "MENÚ · Café de filtro $2.75") },
    { kind: "sign", x: 1852, y: 1510, z: 52, text: n("Drive-thru → Order here", "得来速 → 在此点餐", "ドライブスルー → こちらでご注文", "드라이브 스루 → 여기서 주문", "Autoservicio → Pida aquí") },
    { kind: "sign", x: 1640, y: 1436, z: 30, text: n("Pay & pick up at window", "窗口付款取餐", "お支払い・お受け取りは窓口で", "창구에서 계산 & 픽업", "Pague y recoja en la ventanilla") },
    { kind: "sign", x: 1960, y: 1376, z: 30, text: n("Customer parking", "顾客停车位", "お客様駐車場", "고객 주차장", "Aparcamiento clientes") },
  ],
};
