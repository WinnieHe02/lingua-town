// Hoshimaru Ramen (らーめん 星丸): a small ramen counter on Sakura Street in Little Tokyo.
//
// Place checklist
// 1. Communication unique to this place: reading a Japanese meal-ticket machine (食券機), handing over
//    the ticket and answering the staff's questions about how you like your bowl (noodle firmness,
//    soup richness, oil), and ordering 替玉 (kaedama: extra noodles for the soup you have left).
//    Culture: you don't reply to いらっしゃいませ, slurping is fine, there's no tipping and no bill.
// 2. Real-life need or interest hook: both: eating out (a survival skill, including asking what's in
//    the soup) and an interest hook (ramen).
// 3. Multiplayer hook: a counter where friends sit side by side; everyone buys their own tickets
//    (the ticket in your hand is visible proof of what you ordered).
// 4. IP-safe: the shop, its name, the staff and the menu are fictional. No real chains or logos.
//
// Format: see places/README.md. The ticket machine: shared/ramen.js, server/ramen.js, public/js/ui/ramen.js.
import { n } from "./_kit.js";
import { MENU, MACHINE, RAMEN_SHOP, MACHINE_BOX } from "../shared/ramen.js";

const bowlArt = food => ({ kind: "bowl", food });

export default {
  id: "ramen",
  district: "littletokyo",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Hoshimaru Ramen, a Japanese ramen counter on Sakura Street in Little Tokyo, Los Angeles, USA", culture: "Japanese ramen-shop customs, kept by its Japanese owner: buy meal tickets at the machine outside, hand them over, いらっしゃいませ is a welcome shout, slurping is fine, no tipping (unusual in LA, but this shop follows Japanese custom)", menuLang: "ja" },
  name: n("Hoshimaru Ramen", "星丸拉面", "らーめん 星丸", "호시마루 라멘", "Ramen Hoshimaru"),
  groups: ["food", "!all"],
  building: {
    ...RAMEN_SHOP, doorSide: "south", // (shared/ramen.js: the ticket machine outside follows the shop)
    counter: { dx: 30, dy: 48, w: 170, h: 18 },
    floor: "#efe3cf", wall: "#3a3030", accent: "#c0392b", sign: "🍜",
    style: { wall: "#f4e4cc", trim: "#3a3030", roof: "#3a3030", awning: ["#c0392b", "#f4e4cc"] },
    decor: false,
  },
  interior: { art: "ramen", floor: "planks" },
  // the meal-ticket machine (食券機) on the street, against the shop front left of the door (shared/ramen.js)
  props: [{ art: "ticketMachine", ...MACHINE_BOX, solid: true, group: "ramen" }],
  dialogue: { art: "ramen" },
  audio: { music: "littletokyo", ambience: "restaurant" },
  // the staff hands over what's on your meal tickets (server/ramen.js checks the ticket; it becomes the receipt)
  handover: { kind: "food", tickets: true },
  research: { tags: ["survival", "interest", "food", "district"] },
  characters: [
    {
      id: "ramenchef",
      order: 15,
      x: RAMEN_SHOP.x + 110, // (behind the counter)
      y: RAMEN_SHOP.y + 28,
      color: "#3a3030",
      name: n("Chef", "店长", "大将", "사장님", "Cocinero"),
      voice: { gender: "m", pitch: 0.9, rate: 1.08 },
      look: {
        look: { skin: "light", hair: "short", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "white" }, bottom: { itemId: "trousers", color: "black" } },
        apron: "#3a3030",
        hat: { id: "bandana", hex: "#ffffff" },
      },
      route: [[60, 26, 6000], [150, 26, 4000], [115, 28, 7000], [40, 24, 3000]],
      persona: {
        roleShort: "ramen chef",
        displayName: n("Kenta", "健太", "ケンタ", "켄타", "Kenta"),
        role: "chef and owner of Hoshimaru Ramen, a small eight-seat ramen counter on Sakura Street in Little Tokyo; he came from Fukuoka ten years ago",
        personality: "Energetic, loud in the friendly way of a busy ramen counter, proud of his soup (he simmers it for twelve hours), quick and a bit gruff when busy but warm underneath; loves it when customers order kaedama.",
        scene: "You're behind the counter in steam, with big stock pots behind you. Customers buy tickets at the meal-ticket machine (食券機) that stands outside on the street, just left of the shop door, and hand them to you over the counter.",
        opening: "[A customer comes in through the noren curtain. Shout the shop's welcome in Japanese, いらっしゃいませ! (it's a shout of welcome, not a question; this one word stays Japanese for everyone), then one short line in the language you speak with this customer (see How you speak here).]",
        openingKnown: "[{name} comes in through the noren curtain. You recognise them: shout いらっしゃいませ! (this one word in Japanese for everyone), then greet them as a regular in the language you speak with this customer.]",
        knowledge: `How this shop works (a 食券制 shop, like most ramen counters in Japan):
- Customers buy a ticket for each thing at the meal-ticket machine (食券機) outside, just left of the door, then hand you the tickets. You NEVER take money, there's no bill at the end and no tipping. If someone tries to order or pay without a ticket, point them to the machine outside by the door (in Japanese you'd say 「食券をお願いします」 / 「先に食券をお買い求めください」).
- With a ramen ticket, ask how they like it (お好みは？): noodle firmness (麺のかたさ: かため / ふつう / やわらかめ), soup richness (味の濃さ: 濃いめ / ふつう / 薄め) and oil (油の量: 多め / ふつう / 少なめ). "ふつう" (regular) is fine for any of them. Then make the bowl and hand it over.
- Kaedama (替玉): when they've eaten the noodles but have soup left, they can call out 「替玉お願いします」 for a fresh serving of noodles dropped into the same soup. It needs its own 替玉 ticket (1 coin); ask for one if they don't have it. Ask how firm (most people go かため for kaedama). Only for someone who already has a bowl of ramen.
- The menu (prices are in coins, on the machine): 醤油らーめん shoyu (soy sauce; the soup is chicken-based, no pork in the soup), 味噌らーめん miso (pork-and-chicken soup), とんこつらーめん tonkotsu (rich, creamy pork-bone soup, your Fukuoka speciality, thin noodles), 替玉 kaedama, 餃子 gyoza (pork), ライス rice, ウーロン茶 oolong tea. Every ramen comes with チャーシュー (pork chashu), a half egg, spring onion and nori; you can leave the chashu off (チャーシュー抜き) or anything else if asked.
- Slurping is normal and even a compliment. Customers usually say 「ごちそうさまでした」 when they leave; you answer 「ありがとうございました！」.`,
        reference: {
          // the price list (the machine itself is outside by the door: not to be confused with it)
          title: n("Menu", "菜单", "メニュー", "메뉴", "Menú"),
          items: MENU.map(m => ({ label: m.name, price: n(...Array(5).fill(`🪙 ${m.coins}`)), note: m.ja })),
        },
        freeChat: "There is no particular task: be a busy, friendly ramen chef (take their tickets, ask how they like their bowl, chat about ramen and Fukuoka).",
      },
    },
  ],
  tasks: [
    {
      id: "ramen-order",
      level: 1,
      outcome: "served",
      goal: n("At Hoshimaru Ramen, buy a ticket for {bowl} at the meal-ticket machine, hand it over, and get your noodles {firm}.",
        "在星丸拉面，用餐券机买一张{bowl}的券，交给店长，面要{firm}。",
        "らーめん 星丸で、食券機で{bowl}の食券を買って渡し、麺を{firm}にしてもらおう。",
        "호시마루 라멘에서 식권 발매기로 {bowl} 식권을 사서 건네고, 면을 {firm} 해 달라고 하기.",
        "En Ramen Hoshimaru, compra en la máquina un ticket de {bowl}, entrégalo y pide los fideos {firm}."),
      hidden: "The customer wants {bowl}, with the noodles {firm}. When they hand you a ramen ticket, ask how they like it (noodle firmness, soup, oil). The task is complete once you've served the bowl (handed it over with item_delivered) after they told you how they want the noodles.",
      vars: {
        bowl: [MENU[0].name, MENU[1].name, MENU[2].name],
        firm: [
          n("firm (かため)", "硬一点（かため）", "かため", "단단하게 (かため)", "duros (かため)"),
          n("soft (やわらかめ)", "软一点（やわらかめ）", "やわらかめ", "부드럽게 (やわらかめ)", "blandos (やわらかめ)"),
        ],
      },
      complications: [
        "It's busy: rattle off all three questions (firmness, soup, oil) in one quick breath; slow down and ask again one by one only if they look lost.",
        "Their ticket is for a different ramen than they ask for: point it out kindly (the ticket decides; they can buy another).",
      ],
    },
    {
      id: "ramen-side",
      level: 1,
      outcome: "served",
      goal: n("At Hoshimaru Ramen, order a bowl of ramen with {side}, and ask for a glass of water.",
        "在星丸拉面点一碗拉面加{side}，再要一杯水。",
        "らーめん 星丸で、らーめんと{side}を注文して、お水（お冷）を頼もう。",
        "호시마루 라멘에서 라멘과 {side}을(를) 주문하고, 물 한 잔 달라고 하기.",
        "En Ramen Hoshimaru, pide un ramen con {side} y pide un vaso de agua."),
      hidden: "The customer wants a ramen and {side}: each needs its own ticket (if they only have the ramen ticket, ask for the other one). Water (お冷) is free: when they ask, pour it from the jug on the counter (no hand-over needed). The task is complete once you've served the ramen (and the {side} if they had its ticket) and they've asked for water.",
      vars: {
        side: [
          n("gyoza", "煎饺", "餃子", "교자", "gyoza"),
          n("a bowl of rice", "一碗米饭", "ライス", "공기밥", "un cuenco de arroz"),
        ],
      },
      complications: ["You're busy: answer the water request with a quick 「お冷はセルフでお願いします」-style pointer to the jug (in your speaking language), then pour it for them anyway with a smile."],
    },
    {
      id: "ramen-recommend",
      level: 3,
      outcome: "served",
      goal: n("Ask Kenta to recommend a bowl for someone who {wants}, ask why he recommends it, then order it.",
        "请健太给{wants}的人推荐一碗拉面，问问为什么推荐它，然后点这一碗。",
        "{wants}人におすすめのらーめんをケンタさんに聞いて、理由も聞いてから、それを注文しよう。",
        "{wants} 사람에게 맞는 라멘을 켄타에게 추천받고, 왜 추천하는지 물어본 다음 그걸 주문하기.",
        "Pídele a Kenta que te recomiende un ramen para alguien que {wants}, pregúntale por qué y pídelo."),
      hidden: "The customer will ask what you'd recommend for someone who {wants}. Recommend honestly from the menu (rich: tonkotsu 濃いめ, maybe 油多め; light: shoyu 薄め; very hungry: tonkotsu with a kaedama or rice) and give a reason or two. The task is complete once they've asked why, handed you the ticket for your recommendation and you've served it.",
      vars: {
        wants: [
          n("loves a rich, heavy soup", "喜欢浓厚汤底", "こってりしたスープが好きな", "진하고 묵직한 국물을 좋아하는", "le encanta un caldo intenso"),
          n("wants something light", "想吃清淡一点", "あっさりしたものが食べたい", "담백한 걸 먹고 싶은", "quiere algo ligero"),
          n("is very hungry", "特别饿", "すごくお腹がすいている", "배가 무척 고픈", "tiene mucha hambre"),
        ],
      },
      complications: ["Mention a seasonal special that isn't on the machine (yuzu shio, sold out today), then recommend something that is."],
    },
    {
      id: "ramen-fix",
      level: 3,
      outcome: "delivered",
      goal: n("At Hoshimaru Ramen, order your ramen with the soup 薄め (light). If something's wrong with it, politely tell the chef and sort it out.",
        "在星丸拉面点拉面，汤要「薄め」（淡一点）。如果有问题，礼貌地告诉店长并解决。",
        "らーめん 星丸で、スープを「薄め」にしてらーめんを注文しよう。何か問題があれば、ていねいに伝えて解決しよう。",
        "호시마루 라멘에서 국물을 「薄め」(연하게)로 라멘을 주문하기. 문제가 있으면 정중하게 말해서 해결하기.",
        "En Ramen Hoshimaru, pide tu ramen con el caldo 薄め (suave). Si algo va mal, díselo al cocinero con educación y soluciónalo."),
      hidden: "The customer will ask for their soup 薄め (light). In the rush you make it 濃いめ (strong) by mistake: hand over the bowl with 濃いめ on the receipt (matches_order false) and don't mention it. If they politely point it out, apologise warmly and fix it: add some light soup to soften it (スープ割り) or offer to remake it; they don't need a new ticket. The task is complete once they've explained the problem and you've agreed a fix.",
      vars: {},
      complications: [],
    },
    {
      id: "ramen-kaedama",
      level: 2,
      outcome: "kaedama",
      goal: n("Have a bowl of tonkotsu ramen at Hoshimaru Ramen, and when your noodles are gone, order a kaedama (替玉: extra noodles for your soup).",
        "在星丸拉面吃一碗豚骨拉面，面吃完以后，加一份替玉（加面，泡在剩下的汤里）。",
        "らーめん 星丸でとんこつらーめんを食べて、麺がなくなったら替玉を頼もう。",
        "호시마루 라멘에서 돈코츠 라멘을 먹고, 면을 다 먹으면 카에다마(替玉: 남은 국물에 넣을 면 추가)를 주문하기.",
        "Come un ramen tonkotsu en Ramen Hoshimaru y, cuando se acaben los fideos, pide un kaedama (替玉: más fideos para el caldo que queda)."),
      hidden: "The customer will eat tonkotsu ramen and then order kaedama. If they don't have their tonkotsu yet, take the ticket and serve it first (ask their preferences). After serving the bowl, wait for them: don't suggest kaedama yourself. When they ask for kaedama, it needs a 替玉 ticket; if they don't have one, tell them to buy it at the machine. The task is complete once you've served the kaedama (item \"kaedama\").",
      opening: "[A customer comes in through the noren curtain. Shout いらっしゃいませ! (this one word in Japanese for everyone), then one short line in the language you speak with this customer.]",
      vars: {},
      complications: [
        "When they ask for kaedama, ask how firm they want it (most people say かため or バリカタ, very firm); wait for the answer before serving.",
      ],
    },
    {
      id: "ramen-pork",
      level: 2,
      outcome: "served",
      goal: n("You don't eat pork. Ask the chef at Hoshimaru Ramen which ramen has no pork in it, and order it {without}.",
        "你不吃猪肉。问问星丸拉面的店长哪种拉面不含猪肉，然后点一碗，{without}。",
        "豚肉が食べられない。らーめん 星丸の大将に豚肉が入っていないらーめんを聞いて、{without}で注文しよう。",
        "돼지고기를 못 먹어요. 호시마루 라멘 사장님께 돼지고기가 안 들어간 라멘이 뭔지 묻고, {without} 주문하기.",
        "No comes cerdo. Pregunta al cocinero de Ramen Hoshimaru qué ramen no lleva cerdo y pídelo {without}."),
      hidden: "The customer doesn't eat pork; act as if you don't know until they say so. The answer: 醤油らーめん (shoyu): its soup is chicken-based; but every bowl comes with chashu (pork), so it must be made チャーシュー抜き (without the chashu). Miso and tonkotsu soups contain pork. The task is complete once they have a shoyu ticket, have asked for it {without}, and you've served it (say on the receipt it's without chashu).",
      vars: {
        without: [n("without the chashu (pork slices)", "不要叉烧（猪肉片）", "チャーシュー抜き", "차슈(돼지고기) 빼고", "sin chashu (lonchas de cerdo)")],
      },
      complications: [
        "They first hand you a miso ticket: warn them miso soup has pork in it, and that they can buy a shoyu ticket instead.",
      ],
    },
  ],
  items: [
    { id: "shoyu_ramen", effect: "full", art: bowlArt("shoyu"), name: MENU[0].name },
    { id: "miso_ramen", effect: "full", art: bowlArt("miso"), name: MENU[1].name },
    { id: "tonkotsu_ramen", effect: "full", art: bowlArt("tonkotsu"), name: MENU[2].name },
    { id: "kaedama", effect: "full", art: { kind: "plate", food: "noodles" }, name: MENU[3].name },
    { id: "lt_gyoza", effect: "full", art: { kind: "plate", food: "dumplings" }, name: MENU[4].name },
    { id: "lt_rice", effect: "full", art: bowlArt("rice"), name: MENU[5].name },
    { id: "oolong_tea", effect: "calm", art: { kind: "glass", liquid: "#b5651d" }, name: MENU[6].name },
  ],
  // curated Japanese for learners of Japanese (reviewed: false until a native speaker checks them: docs/little-tokyo-review.md)
  expressions: [
    { id: "ja-shokken", lang: "ja", text: "食券", match: ["食券"], register: "neutral", minLevel: 1, reviewed: false,
      meaning: n("meal ticket (from the machine)", "餐券（从售票机买）", "", "식권", "ticket de comida (de la máquina)"),
      note: n("Buy it at the 食券機 by the door, then hand it to the staff: 「食券お願いします」 is what you'll hear if you forget.", "在门口的食券机买，然后交给店员；忘了的话会听到「食券お願いします」。", "", "문 옆 식권 발매기에서 사서 직원에게 건네요. 잊으면 「食券お願いします」라는 말을 들어요.", "Se compra en la máquina de la puerta y se da al personal; si se te olvida oirás «食券お願いします».") },
    { id: "ja-katame", lang: "ja", text: "かため", match: ["かため", "固め", "硬め", "バリカタ"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("(noodles) firm", "（面）硬一点", "", "(면) 단단하게", "(fideos) duros"),
      note: n("The answer to 「麺のかたさは？」: かため (firm), ふつう (regular), やわらかめ (soft). Tonkotsu fans go even firmer: バリカタ.", "回答「麺のかたさは？」：かため（硬）、ふつう（普通）、やわらかめ（软）。豚骨爱好者会要更硬的：バリカタ。", "", "「麺のかたさは？」에 대한 대답: かため(단단하게), ふつう(보통), やわらかめ(부드럽게). 돈코츠 팬은 더 단단한 バリカタ.", "Respuesta a «麺のかたさは？»: かため (duros), ふつう (normales), やわらかめ (blandos). Los fans del tonkotsu piden バリカタ.") },
    { id: "ja-koime", lang: "ja", text: "濃いめ", match: ["濃いめ", "こいめ", "薄め", "うすめ"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("(soup) stronger; 薄め = lighter", "（汤）浓一点；薄め = 淡一点", "", "(국물) 진하게; 薄め = 연하게", "(caldo) más fuerte; 薄め = más suave"),
      note: n("For 「味の濃さは？」 (how strong?). Also 油多め / 油少なめ for more or less oil; ふつう if you don't mind.", "用来回答「味の濃さは？」。油可以说油多め／油少なめ；无所谓就说ふつう。", "", "「味の濃さは？」(간은요?)에 대한 대답. 기름은 油多め / 油少なめ, 상관없으면 ふつう.", "Para «味の濃さは？». Para la grasa, 油多め / 油少なめ; si te da igual, ふつう.") },
    { id: "ja-kaedama", lang: "ja", text: "替玉お願いします", match: ["替玉", "かえだま"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("extra noodles, please (for the soup you have left)", "请给我加面（泡在剩下的汤里）", "", "면 추가해 주세요 (남은 국물에)", "más fideos, por favor (para el caldo que queda)"),
      note: n("Order it when the noodles are gone but the soup isn't: don't drink all the soup first! Many shops sell 替玉 on the ticket machine.", "面吃完、汤还在的时候点；别先把汤喝光！很多店的食券机上也有替玉。", "", "면은 다 먹고 국물은 남았을 때 시켜요. 국물을 먼저 다 마시면 안 돼요! 식권 발매기에 替玉가 있는 가게도 많아요.", "Se pide cuando se acaban los fideos pero queda caldo: ¡no te bebas el caldo antes! Muchas tiendas lo venden en la máquina.") },
    { id: "ja-nuki", lang: "ja", text: "〜抜きで", match: ["抜きで", "抜き", "ぬきで"], register: "neutral", minLevel: 3, reviewed: false,
      meaning: n("without …", "不要……", "", "…빼고", "sin …"),
      note: n("Put it after what you don't want: 「チャーシュー抜きで」 (no pork slices), 「ネギ抜きで」 (no spring onion).", "放在不要的东西后面：「チャーシュー抜きで」（不要叉烧）、「ネギ抜きで」（不要葱）。", "", "빼고 싶은 것 뒤에 붙여요: 「チャーシュー抜きで」(차슈 빼고), 「ネギ抜きで」(파 빼고).", "Va detrás de lo que no quieres: «チャーシュー抜きで» (sin cerdo), «ネギ抜きで» (sin cebolleta).") },
    { id: "ja-gochisousama", lang: "ja", text: "ごちそうさまでした", match: ["ごちそうさま", "ご馳走様", "ごちそうさまでした"], register: "neutral", minLevel: 1, reviewed: false,
      meaning: n("thank you for the meal (said as you leave)", "谢谢款待（吃完离开时说）", "", "잘 먹었습니다 (나갈 때)", "gracias por la comida (al irse)"),
      note: n("Say it to the staff on your way out; they'll shout 「ありがとうございました！」 back. You don't answer いらっしゃいませ, but you do say this.", "离开时对店员说，他们会回一句「ありがとうございました！」。いらっしゃいませ不用回答，但这句要说。", "", "나가면서 직원에게 말하면 「ありがとうございました！」라고 외쳐 줘요. いらっしゃいませ에는 대답 안 해도 되지만 이건 말해요.", "Díselo al personal al salir; te contestarán «ありがとうございました！». A いらっしゃいませ no se contesta, pero esto sí se dice.") },
  ],
  cultureTips: [
    { id: "lt-shokken", reviewed: false,
      title: n("Ticket first, then the counter", "先买券，再上柜台", "先に食券、それからカウンター", "식권 먼저, 그다음 카운터", "Primero el ticket, luego la barra"),
      text: n("Many ramen shops in Japan are 食券制: you buy a ticket for each thing at the machine by the door, then hand the tickets to the staff. You've paid already, so there's no bill at the end; just stand up and go.",
        "日本很多拉面店是「食券制」：在门口的机器上每样东西买一张券，再把券交给店员。钱已经付过了，所以最后不用结账，吃完起身就走。",
        "日本のラーメン屋の多くは食券制。入口の券売機で一品ずつ食券を買って、店員さんに渡します。先に払っているので、最後に会計はなく、食べたらそのまま帰ってOK。",
        "일본의 라멘 가게는 대부분 식권제예요. 입구의 발매기에서 메뉴마다 식권을 사서 직원에게 건네요. 이미 돈을 냈으니 마지막에 계산은 없어요. 다 먹으면 그냥 일어나서 나가면 돼요.",
        "Muchos ramen de Japón funcionan con tickets: compras en la máquina de la puerta un ticket por cada cosa y se los das al personal. Ya has pagado, así que al final no hay cuenta: te levantas y te vas.") },
    { id: "lt-irasshaimase", reviewed: false,
      title: n("You don't answer いらっしゃいませ", "いらっしゃいませ 不用回答", "「いらっしゃいませ」には返事しなくていい", "いらっしゃいませ에는 대답 안 해도 돼요", "A いらっしゃいませ no se contesta"),
      text: n("いらっしゃいませ (\"welcome!\") is shouted at everyone who comes in, often by all the staff at once. It isn't a greeting that expects a reply: customers usually just nod or say nothing and go to the ticket machine. Answering \"hello\" isn't rude, but it can get a puzzled look.",
        "「いらっしゃいませ」（欢迎光临）是对每个进店的人喊的，常常全体店员一起喊。它不是需要回应的问候：顾客一般点个头或什么都不说，直接去买券。回一句「你好」不算没礼貌，但店员可能会愣一下。",
        "「いらっしゃいませ」は入ってきた人みんなに向けて、店員さん全員で言うことも多いあいさつです。返事を求めるものではないので、お客さんはたいてい会釈するか何も言わずに券売機へ。「こんにちは」と返しても失礼ではありませんが、ちょっと驚かれるかも。",
        "いらっしゃいませ(어서 오세요)는 들어오는 모든 사람에게 외치는 말이고, 직원 모두가 한꺼번에 외치기도 해요. 대답을 기대하는 인사가 아니라서 손님은 보통 고개만 살짝 숙이거나 아무 말 없이 발매기로 가요. \"안녕하세요\"라고 대답해도 무례한 건 아니지만, 직원이 살짝 당황할 수 있어요.",
        "いらっしゃいませ («¡bienvenido!») se le grita a todo el que entra, a menudo todo el personal a la vez. No es un saludo que espere respuesta: los clientes suelen hacer un gesto con la cabeza o no decir nada e ir a la máquina. Contestar «hola» no es de mala educación, pero puede que te miren extrañados.") },
    { id: "lt-slurp", reviewed: false,
      title: n("Slurp away", "放心吸面", "すすってOK", "후루룩 먹어도 돼요", "Sorber está bien"),
      text: n("In a ramen shop, slurping your noodles is normal: it cools them down and brings out the smell of the soup, and to the chef it sounds like you're enjoying it. Eat fast while the noodles are firm; it's fine to lift the bowl and drink the soup.",
        "在拉面店，吸溜着吃面很正常：可以让面凉一点，也更能吃出汤的香味，在店长听来是你吃得香。趁面还筋道快点吃；端起碗喝汤也没问题。",
        "ラーメン屋では麺をすするのは普通のこと。麺が冷めて、スープの香りも引き立ちます。大将にはおいしそうに聞こえます。麺がのびないうちに早めに食べよう。どんぶりを持ってスープを飲んでもOK。",
        "라멘 가게에서는 면을 후루룩 소리 내서 먹는 게 자연스러워요. 면이 식고 국물 향도 더 살아나서, 사장님에게는 맛있게 먹는 소리로 들려요. 면이 불기 전에 빨리 먹고, 그릇을 들고 국물을 마셔도 괜찮아요.",
        "En un ramen, sorber los fideos es normal: los enfría y realza el aroma del caldo, y al cocinero le suena a que te gusta. Come rápido mientras están firmes; se puede levantar el cuenco y beber el caldo.") },
    { id: "lt-notip", reviewed: false,
      title: n("No tipping", "不用给小费", "チップはいらない", "팁은 안 줘요", "Sin propina"),
      text: n("There's no tipping in Japan, and that goes for Japanese restaurants abroad that follow Japanese custom like this one. Leaving extra money can even lead to the staff running after you to give it back. A 「ごちそうさまでした」 on your way out is the thank-you.",
        "日本没有给小费的习惯，像这家一样按日本规矩经营的海外日本餐馆也是如此。多留钱的话，店员甚至可能追出来还给你。离开时说一句「ごちそうさまでした」就是最好的感谢。",
        "日本にはチップの習慣がなく、ここのように日本式でやっている海外の店も同じです。お金を多めに置いていくと、店員さんが返しに追いかけてくることも。帰るときの「ごちそうさまでした」がお礼になります。",
        "일본에는 팁 문화가 없고, 여기처럼 일본식으로 운영하는 해외 가게도 마찬가지예요. 돈을 더 두고 가면 직원이 돌려주려고 쫓아올 수도 있어요. 나갈 때 「ごちそうさまでした」라고 하는 게 감사 인사예요.",
        "En Japón no se deja propina, y lo mismo en restaurantes japoneses del extranjero que siguen esa costumbre, como este. Si dejas dinero de más, puede que salgan corriendo a devolvértelo. Un «ごちそうさまでした» al salir es el agradecimiento.") },
  ],
  signs: [
    // (the shop's name is on its back wall, drawn with the building)
    { kind: "board", bilingual: true, x: RAMEN_SHOP.x + 168, y: RAMEN_SHOP.y + RAMEN_SHOP.h + 3, z: 40, text: n("Open", "营业中", "営業中", "영업 중", "Abierto") },
    // the meal-ticket machine on the street, left of the door (shared/ramen.js → MACHINE_BOX)
    { kind: "board", localOnly: true, x: MACHINE_BOX.x + MACHINE_BOX.w / 2, y: MACHINE_BOX.y + MACHINE_BOX.h, z: 16, text: MACHINE.machine } // (食券機, like the real one; tap to read it),
  ],
};
