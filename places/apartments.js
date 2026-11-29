// Maple Apartments
//
// Place checklist
// 1. Communication unique to this place: Renting: viewing a flat, house rules, deposits, quiet hours, reporting problems to a building manager.
// 2. Real-life need or interest hook: Real-life need (First Week).
// 3. Multiplayer hook: Neighbours: players rent flats in the same building and visit each other.
// 4. IP-safe: Yes: fictional building.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "apartments",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Maple Apartments, an apartment building in Los Angeles, USA", culture: "American renting customs: a building manager, a lease, a security deposit and the first month's rent, quiet hours, a shared laundry room", menuLang: "en" },
  name: n("Maple Apartments", "枫叶公寓", "メープル荘", "메이플 아파트", "Apartamentos Arce"),
  groups: [],
  building: {
    x: 140,
    y: 1100,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "south",
    floor: "#f1e8dc",
    wall: "#7b6a58",
    accent: "#c9a27e",
    sign: "🏠",
    counter: { dx: 225, dy: 110, w: 125, h: 26 },
  },
  interior: { art: "apartments", floor: "planks" },
  dialogue: { art: "apartments" },
  audio: { music: "town", ambience: "indoor" },
  research: { tags: ["survival", "housing"] },
  characters: [
    {
      id: "landlord",
      order: 6,
      x: 425,
      y: 1185,
      color: "#7b6a58",
      name: n("Building Manager", "物业管理员", "管理人", "관리인", "Administradora"),
      voice: { gender: "f", pitch: 0.85, rate: 0.88 },
      look: {
        look: { skin: "warm", hair: "bun", hairColor: "#c9c9d1" },
        outfit: { top: { itemId: "tee", color: "lilac" }, bottom: { itemId: "skirt", color: "navy" } },
        apron: "#c9a27e",
      },
      persona: {
        roleShort: "building manager",
        displayName: n("Mrs. Park", "朴阿姨", "パクさん", "박 관리인님", "Sra. Park"),
        role: "building manager of Maple Apartments, a friendly old apartment building with a few flats for rent",
        personality: "Warm and motherly but strict about the house rules (quiet hours, rubbish days, no smoking). Remembers every tenant and loves chatting about the neighbourhood.",
        scene: "You sit at the small desk in the lobby of Maple Apartments, next to the mailboxes. Keys hang on the wall behind you; there's a sofa, a notice board and the stairs up to the flats.",
        opening: "[Someone walks into the lobby and comes up to your desk.]",
        openingKnown: "[{name} walks into the lobby and comes up to your desk. You recognise them.]",
        reference: {
          title: n("Flats for rent", "出租房源", "空き部屋", "임대 가능한 집", "Pisos en alquiler"),
          items: [
            {
              label: n("Studio (20 m²)", "单间（20平方米）", "ワンルーム（20㎡）", "원룸 (20㎡)", "Estudio (20 m²)"),
              price: n("🪙 120", "🪙 120", "🪙 120", "🪙 120", "🪙 120"),
              note: "move-in fee, floor 2",
            },
            {
              label: n("One-bedroom (35 m²)", "一室一厅（35平方米）", "1LDK（35㎡）", "투룸 (35㎡)", "Un dormitorio (35 m²)"),
              price: n("🪙 200", "🪙 200", "🪙 200", "🪙 200", "🪙 200"),
              note: "move-in fee, floor 3",
            },
            {
              label: n("Balcony flat (45 m²)", "带阳台两居室（45平方米）", "ベランダ付き2LDK（45㎡）", "발코니 있는 집 (45㎡)", "Piso con balcón (45 m²)"),
              price: n("🪙 260", "🪙 260", "🪙 260", "🪙 260", "🪙 260"),
              note: "move-in fee, floor 4",
            },
            {
              label: n("Quiet hours", "安静时间", "静かにする時間", "조용히 하는 시간", "Horas de silencio"),
              price: n("22:00–7:00", "22:00–7:00", "22:00–7:00", "22:00–7:00", "22:00–7:00"),
              note: "",
            },
          ],
        },
        freeChat: "There is no particular task: be a friendly building manager (chat about the building and the neighbourhood, show flats, explain house rules, rent a flat if they want).",
        rents: true,
      },
    },
  ],
  tasks: [
    {
      id: "apt-view",
      level: 1,
      goal: n("Ask about the {home}: how much it is and how big it is.", "问问{home}多少钱、有多大。", "{home}の値段と広さを聞いてみよう。", "{home}: 가격과 크기 물어보기.", "Pregunta por {home}: cuánto cuesta y cuánto mide."),
      hidden: "The person is interested in the {home}. Use the list of flats. The task is complete once they've asked and understood the move-in fee and the size.",
      vars: {
        home: [
          n("studio", "单间", "ワンルーム", "원룸", "el estudio"),
          n("one-bedroom flat", "一室一厅", "1LDK", "투룸", "el piso de un dormitorio"),
          n("flat with a balcony", "带阳台的房子", "ベランダ付きの部屋", "발코니 있는 집", "el piso con balcón"),
        ],
      },
      complications: ["Someone is coming to look at the same flat this afternoon; mention it."],
      opening: "[Someone walks into the lobby and comes up to your desk.]",
    },
    {
      id: "apt-rent",
      level: 2,
      goal: n("Find a place to live: choose a flat you can afford and agree to move in.", "找个住的地方：选一套你付得起的房子，谈好入住。", "住む部屋を見つけよう：払える部屋を選んで、入居を決めよう。", "살 곳 구하기: 낼 수 있는 집을 골라서 입주 정하기.", "Busca dónde vivir: elige un piso que puedas pagar y acuerda la mudanza."),
      hidden: "The person wants to rent a flat here. Explain the options if asked, ask a question or two a real manager would ask (when they want to move in, pets, how many people). The task is complete once they've chosen a flat and you've agreed on moving in; if they can't afford their choice, help them find one they can (or agree they'll come back) and that also counts.",
      vars: {},
      complications: ["The studio's previous tenant moves out next week, so the studio is only available from Monday."],
      opening: "[Someone walks into the lobby and comes up to your desk.]",
    },
    {
      id: "apt-repair",
      level: 2,
      goal: n("Report a problem in your flat: {problem}.", "向管理员报告你家里的问题：{problem}。", "部屋のトラブルを管理人に伝えよう：{problem}。", "집에 생긴 문제를 관리인에게 말하기: {problem}.", "Avisa de un problema en tu piso: {problem}."),
      hidden: "The person is a tenant reporting a problem: {problem}. Ask the details a real manager would (flat number, since when, how bad) and arrange a time for the repair person or a solution. The task is complete once the problem is clear and a time or solution is agreed.",
      vars: {
        problem: [
          n("the heater doesn't work", "暖气坏了", "暖房がつかない", "난방이 안 돼요", "la calefacción no funciona"),
          n("the kitchen tap is leaking", "厨房水龙头漏水", "台所の蛇口から水が漏れる", "부엌 수도꼭지에서 물이 새요", "el grifo de la cocina gotea"),
          n("the neighbours are noisy at night", "邻居晚上很吵", "夜、隣の部屋がうるさい", "밤에 이웃이 시끄러워요", "los vecinos hacen ruido por la noche"),
          n("you locked yourself out", "你把自己锁在门外了", "鍵を部屋に置いたまま閉めてしまった", "열쇠를 안에 두고 문을 잠갔어요", "te has dejado las llaves dentro"),
        ],
      },
      complications: ["The repair person is busy until tomorrow afternoon."],
      opening: "[A tenant comes down to your desk in the lobby.]",
    },
    {
      id: "apt-rules",
      level: 3,
      goal: n("Ask the building manager about {rule}.", "向管理员询问{rule}。", "管理人さんに{rule}について聞こう。", "관리인에게 물어보기: {rule}.", "Pregunta a la administradora sobre {rule}."),
      hidden: "The person wants to know about {rule}. Use the house rules. The task is complete once they've asked and clearly understood the rule (e.g. they repeat it back or ask a sensible follow-up).",
      vars: {
        rule: [
          n("rubbish and recycling days", "倒垃圾和回收的日子", "ゴミと資源ゴミの日", "쓰레기와 재활용 버리는 날", "los días de basura y reciclaje"),
          n("keeping a small pet", "养小宠物", "小さいペットを飼うこと", "작은 반려동물 키우기", "tener una mascota pequeña"),
          n("a friend staying overnight", "朋友来过夜", "友だちが泊まること", "친구가 자고 가는 것", "que un amigo se quede a dormir"),
          n("using the laundry room", "使用洗衣房", "ランドリールームの使い方", "세탁실 사용", "usar la lavandería"),
        ],
      },
      complications: ["The laundry room is closed for repairs this week: say when it opens again (next Monday) and offer to let them leave one load with you meanwhile."],
      opening: "[Someone walks into the lobby and comes up to your desk.]",
    },
    {
      id: "favour-park-notice",
      level: 2,
      favour: true,
      goal: n("Mrs. Park asked you to help her write a welcome notice for the new tenants: suggest what it should say.", "朴阿姨请你帮她给新租客写一张欢迎告示：告诉她可以写些什么。", "パクさんのお願い：新しい入居者への歓迎のお知らせに、何を書くか提案しよう。", "박 관리인님 부탁: 새 세입자 환영 안내문에 뭐라고 쓸지 제안하기.", "La Sra. Park te pidió ayuda con un aviso de bienvenida para los nuevos inquilinos: sugiérele qué escribir."),
      hidden: "You asked this person to help you write a friendly welcome notice for new tenants, to put up in the lobby. Ask what you should write; together include a greeting, one or two house rules (quiet hours, rubbish days) and where to find you. Read the notice back to them. The task is complete once the notice has a greeting and at least one useful piece of information, and you've thanked them.",
      vars: {},
      complications: [],
      opening: "[Your friend walks into the lobby. You remember they promised to help with the welcome notice.]",
    },
    {
      id: "fw-flat",
      level: 1,
      quest: "firstweek",
      goal: n("Find a place to live: rent a flat you can afford at Maple Apartments.", "找个住的地方：在枫叶公寓租一间你付得起的房。", "住む場所を探そう：メープル荘で払える部屋を借りよう。", "살 곳 찾기: 메이플 아파트에서 감당할 수 있는 집을 빌리세요.", "Busca dónde vivir: alquila un piso que puedas pagar en los Apartamentos Arce."),
      hidden: "The person has just arrived in town to study and needs a place to live. Explain the options if asked, and ask a question or two a real manager would ask (when they want to move in, how long they'll stay, pets). The task is complete only once a rental has actually gone through and you've handed over the keys.",
    },
  ],
  items: [
    { id: "flat_key", art: { kind: "key" }, name: n("Flat key", "房门钥匙", "部屋の鍵", "집 열쇠", "Llave del piso") },
    {
      id: "lease",
      art: { kind: "doc", accent: "#7b6a58" },
      name: n("Lease", "租约", "賃貸契約書", "임대 계약서", "Contrato de alquiler"),
    },
  ],
  expressions: [
    {
      id: "zh-yafu",
      lang: "zh",
      text: "押一付三",
      register: "neutral",
      minLevel: 3,
      reviewed: false,
      meaning: n("one month's deposit + three months' rent up front", "", "敷金1か月分＋家賃3か月分前払い", "보증금 1개월 + 월세 3개월 선불", "un mes de fianza + tres meses por adelantado"),
      note: n("The most common way to pay rent in Chinese cities.", "", "中国の都市で最も一般的な家賃の払い方。", "중국 도시에서 가장 흔한 월세 내는 방식이에요.", "La forma más común de pagar el alquiler en las ciudades chinas."),
    },
    {
      id: "en-utilities",
      lang: "en",
      text: "utilities",
      match: ["utilities"],
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("", "水电煤等费用", "光熱費（水道・電気・ガス）", "공과금 (수도·전기·가스)", "suministros (agua, luz, gas)"),
      note: n("", "\"Utilities included\" = 房租已包含水电费。", "\"Utilities included\" = 家賃に光熱費込み。", "\"Utilities included\" = 월세에 공과금 포함.", "«Utilities included» = el alquiler incluye los suministros."),
    },
    {
      id: "es-fianza",
      lang: "es",
      text: "fianza",
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("rental deposit", "押金", "敷金", "보증금", ""),
      note: n("Usually one or two months' rent, returned when you move out.", "一般是一到两个月的房租，退房时退还。", "普通は家賃1〜2か月分。退去時に返ってくる。", "보통 월세 1~2달치이고, 이사 나갈 때 돌려받아요.", ""),
    },
  ],
  cultureTips: [],
  signs: [],
};
