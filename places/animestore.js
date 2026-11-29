// Kumomaru Hobby (くもまるホビー): an anime goods store on Sakura Street in Little Tokyo, selling goods
// from the fictional anime "Lantern Fox Patrol" (shared/anime.js).
//
// Place checklist
// 1. Communication unique to this place: fan shopping talk: limited editions and store bonuses (特典),
//    reserving something that comes out later (予約: when it arrives, the deposit, the bonus), how
//    Ichiban Kuji works; then trading can badges with other players using 譲 (have) / 求 (want).
// 2. Real-life need or interest hook: interest / motivation hook (anime fandom).
// 3. Multiplayer hook: blind-box can badges (缶バッジ) collected in a binder and traded between players
//    (learners of Japanese can only confirm once both sides have written in Japanese); one Ichiban
//    Kuji box shared by everyone in town (who'll get the Last One prize?).
// 4. IP-safe: the series, its characters, the goods and the store are fictional. "Ichiban Kuji"-style
//    lotteries are a common shop format; no real brands, logos or series are named or shown.
//
// Format: see places/README.md. Goods and the kuji box: server/anime.js; trades: server/photocards.js
// (kind "goods"); the binder: public/js/ui/goods.js.
import { n } from "./_kit.js";
import { SERIES, ANIME_STORY, KUJI_TIERS } from "../shared/anime.js";
import { ANIME_LOT } from "../shared/littletokyo.js";
import { GACHA_BOX } from "../shared/gacha.js";
const L = ANIME_LOT, FRONT = ANIME_LOT.y + ANIME_LOT.h;

const coins = c => n(...Array(5).fill(`🪙 ${c}`));

export default {
  id: "animestore",
  district: "littletokyo",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Kumomaru Hobby, a Japanese anime-goods store on Sakura Street in Little Tokyo, Los Angeles, USA", culture: "Japanese anime-goods culture in LA: blind boxes, store bonuses (特典), reservations (予約), Ichiban Kuji, gacha machines that take 100-yen coins (a game item here), fans trading with 譲/求", menuLang: "ja" },
  name: n("Kumomaru Hobby", "云丸模玩", "くもまるホビー", "쿠모마루 하비", "Kumomaru Hobby"),
  groups: ["shop", "!all"],
  building: {
    ...ANIME_LOT, doorSide: "south", // (on Sakura Street: shared/littletokyo.js)
    counter: { dx: 24, dy: 44, w: 120, h: 18 },
    floor: "#f2f6fb", wall: "#3d6bb3", accent: "#7ad7f0", sign: "🎐",
    style: { wall: "#e6f2fb", trim: "#3d6bb3", roof: "#3d6bb3", awning: ["#7ad7f0", "#ffffff"] },
    decor: false,
  },
  interior: { art: "animestore", floor: "tiles" },
  // the gacha machines on the street, left of the door, where everyone walking by sees them (shared/gacha.js)
  props: [{ art: "gachaRow", ...GACHA_BOX, solid: true, group: "animestore" }],
  dialogue: { art: "animestore" },
  audio: { music: "littletokyo", ambience: "indoor" },
  // goods are paid in coins; blind boxes, the artbook's bonus and kuji tickets add goods to the binder (server/anime.js)
  handover: { kind: "goods" },
  research: { tags: ["interest", "anime", "district"] },
  characters: [
    {
      id: "animeclerk",
      order: 16,
      x: L.x + 84, // (behind the counter)
      y: L.y + 26,
      color: "#3d6bb3",
      name: n("Store Clerk", "店员", "店員", "점원", "Dependienta"),
      voice: { gender: "f", pitch: 1.15, rate: 1.1 },
      look: {
        look: { skin: "light", hair: "twintails", hairColor: "black" },
        outfit: { top: { itemId: "tee", color: "sky" }, bottom: { itemId: "skirt", color: "navy" }, shoes: { itemId: "sneakers", color: "white" } },
        apron: "#3d6bb3",
      },
      route: [[60, 24, 7000], [110, 26, 4000], [84, 24, 6000], [30, 22, 3000]],
      persona: {
        roleShort: "anime goods store clerk",
        displayName: n("Mika", "美香", "ミカ", "미카", "Mika"),
        role: `part-time clerk at Kumomaru Hobby, a small anime goods store in Little Tokyo, and a huge fan of "${SERIES.title.en}" (her favourite, her 推し, is Tsubaki)`,
        personality: "Bright, fast-talking and nerdy, a little shy until you mention the series, then she can't stop; very precise about store rules (bonuses, reservations, the kuji).",
        scene: "You're behind the counter of a narrow shop packed with goods: shelves of can badges, acrylic stands, plushies, the new artbook, and the Ichiban Kuji prize display with its box of tickets on the counter.",
        opening: "[A customer walks into the store. Greet them like a Japanese shop (いらっしゃいませ in Japanese; it's a shout of welcome, not a question), then one short line in the language you speak with this customer.]",
        openingKnown: "[{name} walks into the store. You recognise them: a fellow fan! Greet them in the language you speak with this customer.]",
        knowledge: `${ANIME_STORY}
In this store (prices in coins; you hand things over and the till takes the coins):
- 缶バッジ blind box (2 coins): one random can badge, you can't choose; 10 designs (a normal and a chibi one of each character) plus a rare secret (シークレット) gold Akari, 1 in 12. Fans trade the doubles: they write 譲 (I have, to give) and 求 (I want), e.g. 「譲：ゴンタ 求：ツバキ」.
- Limited artbook (限定版画集, 6 coins): limited edition, only while stocks last. Its store bonus (店舗特典) here is a Tsubaki can badge you can only get at this store, one per artbook, first come first served.
- Reservations (予約) for the Akari figure (1/7 scale), out next month: a 3-coin deposit now (the rest when it arrives); you hand over a reservation slip (予約票). Reserving here gets the store bonus (予約特典): a postcard of Akari and Mio.
- Ichiban Kuji (一番くじ, 4 coins a draw): a lottery where every ticket wins a prize: A, B, C or D. They pick a ticket, peel it open, and get the prize written on it. The prizes left are shown on the board; whoever draws the last ticket also gets the Last One prize (ラストワン賞). Prizes: ${Object.values(KUJI_TIERS).map(t => t.name.en).join("; ")}.
- Gacha machines (ガチャガチャ) outside on the street, in front of the shop just left of the door: tiny ramen bowls (2), Lantern Fox Patrol mini figures (3), cat keychains (2), priced in 100-yen coins; the odds of every item are printed on each machine; 10 pulls a day per customer. They take only 100-yen coins, which you change at the counter (両替).
You never take money or coins by hand: the till handles it when you hand something over.`,
        reference: {
          title: n("Price list", "价目表", "価格表", "가격표", "Precios"),
          items: [
            { label: n("Can badge blind box", "盲盒徽章", "缶バッジ（ブラインド）", "캔뱃지 블라인드", "Chapa sorpresa"), price: coins(2), note: "random, 1 in 12 secret" },
            { label: n("Limited artbook (+ store bonus)", "限定版画集（附店铺特典）", "限定版画集（店舗特典つき）", "한정판 화집 (매장 특전 포함)", "Libro de arte limitado (+ regalo)"), price: coins(6), note: "bonus: Tsubaki badge" },
            { label: n("Reservation: Akari figure (deposit)", "预约：阿灯手办（订金）", "予約：アカリフィギュア（内金）", "예약: 아카리 피규어 (예약금)", "Reserva: figura de Akari (señal)"), price: coins(3), note: "out next month" },
            { label: n("Ichiban Kuji (1 draw)", "一番赏（抽1次）", "一番くじ（1回）", "이치방쿠지 (1회)", "Ichiban Kuji (1 boleto)"), price: coins(4), note: "every ticket wins" },
          ],
        },
        freeChat: `There is no particular task: chat like an excited fellow fan of "${SERIES.title.en}" (the characters, Season 2, your 推し Tsubaki), and sell them goods if they want.`,
      },
    },
  ],
  tasks: [
    {
      id: "anime-limited",
      level: 1,
      outcome: "item:lfp_artbook",
      goal: n("At Kumomaru Hobby, buy the limited-edition Lantern Fox Patrol artbook, and ask what store bonus (特典) comes with it.",
        "在云丸模玩买一本《灯笼狐巡逻队》限定版画集，问问附送什么店铺特典。",
        "くもまるホビーで『ちょうちん狐パトロール』の限定版画集を買って、どんな特典がつくか聞こう。",
        "쿠모마루 하비에서 <초롱 여우 순찰대> 한정판 화집을 사고, 어떤 특전(特典)이 있는지 물어보기.",
        "En Kumomaru Hobby, compra el libro de arte limitado de La Patrulla del Zorro Farolillo y pregunta qué regalo de la tienda (特典) trae."),
      hidden: "The customer wants the limited artbook and will ask about its store bonus. The task is complete once they've asked about the bonus (you explained it's this store's Tsubaki badge) and you've handed over the artbook (item \"lfp_artbook\").",
      vars: {},
      complications: [
        "There are only two artbooks left; mention it with fan urgency.",
        "At first you think they're asking about the reservation bonus (the postcard); let them clear it up.",
      ],
    },
    {
      id: "anime-gift",
      level: 3,
      outcome: "delivered",
      goal: n("Your friend loves {char} from Lantern Fox Patrol. Ask Mika what would make a good present for a {char} fan, and buy something.",
        "你的朋友很喜欢《灯笼狐巡逻队》里的{char}。问问美香送{char}粉丝什么礼物好，然后买一样。",
        "友だちは『ちょうちん狐パトロール』の{char}推し。{char}のファンへのプレゼントに何がいいかミカさんに聞いて、何か買おう。",
        "친구가 <초롱 여우 순찰대>의 {char}을(를) 정말 좋아해요. {char} 팬에게 줄 선물로 뭐가 좋은지 미카에게 묻고 하나 사기.",
        "A tu amiga le encanta {char} de La Patrulla del Zorro Farolillo. Pregúntale a Mika qué regalo sería bueno para un fan de {char} y compra algo."),
      hidden: "The customer wants a present for a friend whose 推し is {char}. Talk like a fan: suggest things honestly (the blind box is random, so it might not be {char}; the artbook has lots of {char}; the Ichiban Kuji prizes on the board). If they buy a blind box, say it could be anyone. The task is complete once they've asked for advice and you've handed over something they bought.",
      vars: { char: [n("Akari", "阿灯", "アカリ", "아카리", "Akari"), n("Tsubaki", "椿", "ツバキ", "츠바키", "Tsubaki"), n("Gonta", "权太", "ゴンタ", "곤타", "Gonta")] },
      complications: ["Ask whether they'd like it gift-wrapped (プレゼント用に包みますか？, in your speaking language)."],
    },
    {
      id: "anime-soldout",
      level: 3,
      outcome: "item:lfp_book_reservation",
      goal: n("You want the limited artbook, but it might be sold out. Ask when it comes back in, reserve a copy, and check the store bonus still comes with it.",
        "你想买限定版画集，但可能卖完了。问问什么时候再到货，预约一本，并确认还送店铺特典。",
        "限定版画集がほしいけど、売り切れかも。次の入荷日を聞いて、予約して、店舗特典がまだつくか確認しよう。",
        "한정판 화집을 사고 싶은데 품절일 수도 있어요. 언제 다시 들어오는지 묻고, 한 권 예약하고, 매장 특전이 아직 있는지 확인하기.",
        "Quieres el libro de arte limitado, pero quizá esté agotado. Pregunta cuándo vuelve a llegar, reserva uno y comprueba que sigue teniendo el regalo de la tienda."),
      hidden: "Today the limited artbook is SOLD OUT (完売 / 売り切れ): don't sell it. A new delivery comes next Tuesday (入荷は来週の火曜日). They can reserve a copy for a 2-coin deposit: hand over item \"lfp_book_reservation\". The store bonus (the Tsubaki badge) comes with reserved copies too, while it lasts. The task is complete once they've asked when it comes in and about the bonus, and you've handed over the reservation slip.",
      vars: {},
      complications: ["At first you think they mean the figure reservation; let them clear it up."],
    },
    {
      id: "anime-exchange",
      level: 1,
      outcome: "exchange",
      goal: n("The gacha machines at Kumomaru Hobby only take 100-yen coins. Ask the clerk to change {n} of your coins into 100-yen coins, then try a machine.",
        "云丸模玩的扭蛋机只收100日元硬币。请店员把你的{n}个金币换成100日元硬币，然后去试试扭蛋机。",
        "くもまるホビーのガチャは100円玉しか使えない。店員さんにコイン{n}枚を100円玉に両替してもらって、ガチャを回してみよう。",
        "쿠모마루 하비의 가챠는 100엔 동전만 돼요. 점원에게 코인 {n}개를 100엔 동전으로 바꿔 달라고 하고, 가챠를 돌려 보기.",
        "Las máquinas de gacha de Kumomaru Hobby solo aceptan monedas de 100 yenes. Pide a la dependienta que te cambie {n} monedas en monedas de 100 yenes y prueba una máquina."),
      hidden: "The customer wants to change {n} coins into 100-yen coins for the gacha machines (両替). Help them: confirm how many, then hand the 100-yen coins over (set exchange_coins to that number). The task is complete once you've changed their coins.",
      vars: { n: ["2", "3", "4"] },
      complications: ["Ask whether they want them all in 100-yen coins (they do)."],
    },
    {
      id: "anime-reserve",
      level: 2,
      outcome: "item:lfp_reservation",
      goal: n("Reserve the Akari figure that comes out next month. Find out {ask}, and get your reservation slip.",
        "预约下个月发售的阿灯手办。问清楚{ask}，并拿到预约单。",
        "来月発売のアカリのフィギュアを予約しよう。{ask}を確認して、予約票をもらおう。",
        "다음 달에 나오는 아카리 피규어를 예약하기. {ask} 확인하고 예약증 받기.",
        "Reserva la figura de Akari que sale el mes que viene. Averigua {ask} y consigue tu resguardo."),
      hidden: "The customer wants to reserve the Akari figure (out next month). They need to find out {ask}. The deposit is 3 coins; the rest is paid when it arrives; the reservation bonus is an Akari and Mio postcard. Ask for their name for the slip. The task is complete once they've asked about that and you've handed over the reservation slip (item \"lfp_reservation\").",
      vars: {
        ask: [
          n("when it arrives and how much the deposit is", "什么时候到货、订金多少", "いつ入荷するか、内金はいくらか", "언제 들어오는지, 예약금이 얼마인지", "cuándo llega y cuánto es la señal"),
          n("whether there's a reservation bonus (予約特典)", "有没有预约特典", "予約特典があるかどうか", "예약 특전이 있는지", "si hay regalo por reservar (予約特典)"),
        ],
      },
      complications: [
        "Reservations close this Sunday; mention it.",
      ],
    },
    {
      id: "anime-kuji",
      level: 2,
      outcome: "item:kuji_ticket",
      goal: n("Ask the clerk how Ichiban Kuji works and which prizes are still left, then draw once.",
        "问问店员一番赏怎么玩、还剩哪些奖品，然后抽一次。",
        "店員さんに一番くじのやり方と、残っている賞を聞いて、1回引こう。",
        "점원에게 이치방쿠지가 어떻게 하는 건지, 어떤 상이 남았는지 묻고 한 번 뽑기.",
        "Pregunta a la dependienta cómo funciona el Ichiban Kuji y qué premios quedan, y luego juega una vez."),
      hidden: "The customer doesn't know how Ichiban Kuji works. Explain simply (every ticket wins A–D; the board shows what's left; the Last One prize) and tell them what's left in the box (see the box block). The task is complete once they've asked and you've handed over a kuji ticket (item \"kuji_ticket\").",
      vars: {},
      complications: [
        "Get excited about how few tickets are left: someone might get the Last One prize soon.",
      ],
    },
  ],
  items: [
    { id: "cb_blindbox", coins: 2, goods: "blindbox", art: { kind: "parcel" },
      name: n("Can badge blind box", "盲盒徽章", "缶バッジ（ブラインド）", "캔뱃지 블라인드 박스", "Caja sorpresa de chapas") },
    { id: "lfp_artbook", coins: 6, goods: "tokuten", art: { kind: "album", color: "#f08a3e" },
      name: n("Lantern Fox Patrol limited artbook", "《灯笼狐巡逻队》限定版画集", "ちょうちん狐パトロール 限定版画集", "초롱 여우 순찰대 한정판 화집", "Libro de arte limitado de la Patrulla") },
    { id: "lfp_reservation", coins: 3, art: { kind: "doc", accent: "#f08a3e" },
      name: n("Reservation slip: Akari figure", "预约单：阿灯手办", "予約票：アカリ フィギュア", "예약증: 아카리 피규어", "Resguardo de reserva: figura de Akari") },
    { id: "lfp_book_reservation", coins: 2, art: { kind: "doc", accent: "#3d6bb3" },
      name: n("Reservation slip: limited artbook", "预约单：限定版画集", "予約票：限定版画集", "예약증: 한정판 화집", "Resguardo de reserva: libro de arte limitado") },
    { id: "kuji_ticket", coins: 4, goods: "kuji", art: { kind: "doc", accent: "#e05d5d" },
      name: n("Ichiban Kuji ticket", "一番赏抽奖券", "一番くじの券", "이치방쿠지 티켓", "Boleto de Ichiban Kuji") },
  ],
  // curated Japanese for learners of Japanese (reviewed: false until a native speaker checks: docs/little-tokyo-review.md)
  expressions: [
    { id: "ja-tokuten", lang: "ja", text: "特典", match: ["特典"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("bonus (that comes free with a purchase)", "特典（购买附赠的赠品）", "", "특전 (구매 시 받는 덤)", "regalo (que viene con la compra)"),
      note: n("店舗特典 = a bonus only this store gives; 予約特典 = for reserving; 初回特典 = first pressing only. Fans pick the store by its 特典.", "店舗特典＝只有这家店送；予約特典＝预约才有；初回特典＝首批才有。粉丝会按特典选店。", "", "店舗特典 = 이 가게만 주는 특전, 予約特典 = 예약 특전, 初回特典 = 초회 한정. 팬들은 특전 보고 가게를 골라요.", "店舗特典 = solo en esta tienda; 予約特典 = por reservar; 初回特典 = primera tirada. Los fans eligen tienda por el 特典.") },
    { id: "ja-gentei", lang: "ja", text: "限定", match: ["限定"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("limited (edition)", "限定", "", "한정", "limitado"),
      note: n("限定版 = limited edition; 数量限定 = limited quantity; 店舗限定 = only at this store. Often followed by 「なくなり次第終了」 (until they're gone).", "限定版＝限定版；数量限定＝限量；店舗限定＝本店限定。后面常跟「なくなり次第終了」（售完即止）。", "", "限定版 = 한정판, 数量限定 = 수량 한정, 店舗限定 = 매장 한정. 「なくなり次第終了」(소진 시 종료)가 자주 붙어요.", "限定版 = edición limitada; 数量限定 = cantidad limitada; 店舗限定 = solo en esta tienda. Suele ir con «なくなり次第終了» (hasta agotar existencias).") },
    { id: "ja-yoyaku", lang: "ja", text: "予約できますか？", match: ["予約"], register: "neutral", minLevel: 2, reviewed: false,
      meaning: n("can I reserve it?", "可以预约吗？", "", "예약할 수 있어요?", "¿se puede reservar?"),
      note: n("For something not out yet. You'll hear 入荷 (when it comes in), 内金 / 予約金 (deposit) and 予約票 (the slip you bring back).", "用于还没发售的东西。会听到入荷（到货）、内金／予約金（订金）、予約票（取货时带来的单子）。", "", "아직 안 나온 물건에 써요. 入荷(입고), 内金 / 予約金(예약금), 予約票(예약증)라는 말을 듣게 돼요.", "Para algo que aún no ha salido. Oirás 入荷 (cuando llega), 内金 / 予約金 (señal) y 予約票 (el resguardo).") },
    { id: "ja-kuji", lang: "ja", text: "一番くじ", match: ["一番くじ", "くじ"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("Ichiban Kuji (a prize lottery where every ticket wins)", "一番赏（每张都中奖的抽奖）", "", "이치방쿠지 (꽝 없는 경품 추첨)", "Ichiban Kuji (lotería en la que todo boleto gana)"),
      note: n("「1回お願いします」 to draw once. The board shows the prizes left (残り); ラストワン賞 goes to whoever takes the last ticket.", "抽一次说「1回お願いします」。板子上写着剩下的奖（残り）；拿到最后一张的人得ラストワン賞。", "", "한 번 뽑을 때 「1回お願いします」. 판에 남은 상(残り)이 적혀 있고, 마지막 장을 뽑은 사람이 ラストワン賞를 받아요.", "Para jugar una vez: «1回お願いします». El cartel muestra los premios que quedan (残り); el ラストワン賞 es para quien saca el último boleto.") },
    { id: "ja-yuzuru", lang: "ja", text: "譲・求", match: ["譲", "求"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("have (to trade away) · want", "出（可交换的）· 求（想要的）", "", "양도 · 구함", "tengo (para cambiar) · busco"),
      note: n("How fans write trade posts: 「譲：ゴンタ 求：ツバキ」 = I'll give a Gonta, I want a Tsubaki. Then 「交換お願いします！」.", "粉丝发交换帖的写法：「譲：ゴンタ 求：ツバキ」＝出权太，求椿。然后说「交換お願いします！」。", "", "팬들이 교환글을 쓰는 방식: 「譲：ゴンタ 求：ツバキ」 = 곤타 양도, 츠바키 구함. 그리고 「交換お願いします！」.", "Así escriben los fans sus intercambios: «譲：ゴンタ 求：ツバキ» = doy un Gonta, busco una Tsubaki. Y luego «交換お願いします！».") },
    { id: "ja-oshi", lang: "ja", text: "推し", match: ["推し"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("your favourite character (or idol)", "本命（最喜欢的角色或偶像）", "", "최애", "tu personaje (o ídolo) favorito"),
      note: n("「推しは誰ですか？」 = who's your favourite? 推し活 = everything fans do for them (buying goods, going to events).", "「推しは誰ですか？」＝你推谁？推し活＝为本命做的各种应援（买周边、去活动）。", "", "「推しは誰ですか？」 = 최애가 누구예요? 推し活 = 최애를 위한 덕질(굿즈 사기, 이벤트 가기).", "«推しは誰ですか？» = ¿quién es tu favorito? 推し活 = todo lo que hacen los fans por él (comprar productos, ir a eventos).") },
    { id: "ja-ryougae", lang: "ja", text: "両替できますか？", match: ["両替"], register: "neutral", minLevel: 1, reviewed: false,
      meaning: n("can you change some money?", "可以换零钱吗？", "", "환전(동전 교환) 돼요?", "¿me puede cambiar dinero?"),
      note: n("For change at a counter: 「100円玉に両替できますか？」 (into 100-yen coins). Many shops with gacha machines have a change machine (両替機) or staff who'll do it.", "在柜台换零钱：「100円玉に両替できますか？」（换成100日元硬币）。很多有扭蛋机的店有换币机（両替機）或者店员帮忙换。", "", "카운터에서 동전으로 바꿀 때: 「100円玉に両替できますか？」(100엔 동전으로). 가챠가 있는 가게엔 両替機(동전 교환기)가 있거나 직원이 바꿔 줘요.", "Para cambio en el mostrador: «100円玉に両替できますか？» (en monedas de 100). Muchas tiendas con gacha tienen máquina de cambio (両替機) o el personal te lo cambia.") },
    { id: "ja-gacha", lang: "ja", text: "ガチャ", match: ["ガチャ", "ガチャガチャ"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("capsule toy machine (and the toy)", "扭蛋机（和扭蛋）", "", "캡슐 토이 뽑기", "máquina de cápsulas (y el juguete)"),
      note: n("「ガチャを回す」 = turn the handle. 「ダブった」 = I got a double; that's when fans trade (譲/求).", "「ガチャを回す」＝扭一次。「ダブった」＝抽到重复的，这时候粉丝就会交换（譲/求）。", "", "「ガチャを回す」 = 돌리다. 「ダブった」 = 중복이 나왔다; 이럴 때 팬들은 교환해요 (譲/求).", "«ガチャを回す» = girar la palanca. «ダブった» = me ha salido repetido; ahí es cuando los fans intercambian (譲/求).") },
    { id: "ja-koukan", lang: "ja", text: "交換お願いします", match: ["交換"], register: "neutral", minLevel: 1, reviewed: false,
      meaning: n("could we trade, please?", "可以交换吗？", "", "교환 부탁드려요", "¿hacemos un intercambio?"),
      note: n("Polite and standard between fans who don't know each other. Thank them after: 「ありがとうございました！」.", "不认识的粉丝之间礼貌又常用。换完说「ありがとうございました！」。", "", "모르는 팬끼리 쓰는 정중하고 일반적인 말. 교환 후에는 「ありがとうございました！」.", "Educado y normal entre fans que no se conocen. Después: «ありがとうございました！».") },
  ],
  cultureTips: [
    { id: "lt-ryougae", reviewed: false,
      title: n("Gacha machines take 100-yen coins", "扭蛋机只收100日元硬币", "ガチャは100円玉で", "가챠는 100엔 동전으로", "Las gachas funcionan con monedas de 100 yenes"),
      text: n("Japan's capsule-toy machines (ガチャガチャ / ガチャポン) are everywhere: stations, malls, hobby shops. Most take only 100-yen coins, so shops have a change machine (両替機) or staff who'll change money (「両替できますか？」). A turn usually costs 200–500 yen; the toys inside are shown on the front, and many machines list them all. At Kumomaru Hobby there's no change machine: ask Mika at the counter. In this game it's in-game coins only, with the odds printed and a daily limit.",
        "日本的扭蛋机（ガチャガチャ／ガチャポン）随处可见：车站、商场、模玩店。大多数只收100日元硬币，所以店里会有换币机（両替機），或者可以请店员换（「両替できますか？」）。转一次一般200到500日元；机器正面会展示里面的玩具。云丸模玩没有换币机：请柜台的美香帮你换。在这个游戏里只用游戏金币，概率写在机器上，每天有次数上限。",
        "日本のガチャガチャ（ガチャポン）は駅やショッピングモール、ホビーショップなど、どこにでもあります。ほとんどが100円玉専用なので、お店には両替機があったり、店員さんに両替してもらえたりします（「両替できますか？」）。1回200〜500円くらいで、中身は機械の正面に出ています。くもまるホビーには両替機がないので、カウンターのミカさんに頼もう。このゲームではゲーム内コインだけで、確率が表示され、1日の回数に上限があります。",
        "일본의 캡슐 토이 기계(ガチャガチャ / ガチャポン)는 역, 쇼핑몰, 하비숍 등 어디에나 있어요. 대부분 100엔 동전만 받아서, 가게에 동전 교환기(両替機)가 있거나 직원이 바꿔 줘요 (「両替できますか？」). 한 번에 보통 200~500엔이고, 안에 든 장난감은 기계 앞에 나와 있어요. 쿠모마루 하비에는 동전 교환기가 없으니 카운터의 미카에게 부탁하세요. 이 게임에서는 게임 코인만 쓰고, 확률이 표시되며 하루 횟수 제한이 있어요.",
        "Las máquinas de cápsulas de Japón (ガチャガチャ / ガチャポン) están por todas partes: estaciones, centros comerciales, tiendas de hobby. Casi todas aceptan solo monedas de 100 yenes, así que las tiendas tienen una máquina de cambio (両替機) o el personal te cambia («両替できますか？»). Cada tirada cuesta unos 200–500 yenes y los juguetes se ven en la parte delantera. En Kumomaru Hobby no hay máquina de cambio: pídeselo a Mika en el mostrador. En este juego solo se usan monedas del juego, con las probabilidades a la vista y un límite diario.") },
    { id: "lt-tokuten", firstVisit: true, reviewed: false,
      title: n("特典: why fans pick a store", "特典：粉丝为什么挑店买", "特典で店を選ぶ", "특전: 팬들이 가게를 고르는 이유", "特典: por qué los fans eligen tienda"),
      text: n("In Japan the same artbook or Blu-ray often comes with a different free bonus (特典) at each store: a postcard here, a badge there. Fans check the 特典 list and choose where to buy (and reserve early: 予約特典 can run out).",
        "在日本，同一本画集或蓝光在不同的店会附送不同的赠品（特典）：这家送明信片，那家送徽章。粉丝会先查特典表再决定在哪买（还要早点预约：予約特典可能会送完）。",
        "日本では同じ画集やBlu-rayでも、お店ごとに違う特典がつくことがよくあります（ここはポストカード、あっちは缶バッジ）。ファンは特典一覧を見て買う店を決めます（予約特典はなくなることもあるので早めに予約）。",
        "일본에서는 같은 화집이나 블루레이라도 가게마다 다른 무료 특전(特典)이 붙는 경우가 많아요: 여기는 엽서, 저기는 캔뱃지. 팬들은 특전 목록을 보고 살 가게를 정해요 (予約特典은 떨어질 수 있으니 일찍 예약).",
        "En Japón, el mismo libro de arte o Blu-ray suele traer un regalo (特典) distinto en cada tienda: aquí una postal, allí una chapa. Los fans miran la lista de 特典 y eligen dónde comprar (y reservan pronto: el 予約特典 se acaba).") },
    { id: "lt-kuji", reviewed: false,
      title: n("Ichiban Kuji: every ticket wins", "一番赏：每张都中奖", "一番くじ：ハズレなし", "이치방쿠지: 꽝이 없어요", "Ichiban Kuji: todo boleto gana"),
      text: n("Ichiban Kuji is a prize lottery found in Japanese convenience stores and hobby shops: every ticket wins something (A is the rarest). The board shows how many of each prize are left, so fans watch it, and whoever takes the very last ticket also gets the Last One prize (ラストワン賞).",
        "一番赏是日本便利店和模玩店常见的抽奖：每张都中奖（A赏最稀有）。板子上写着每种奖还剩几个，粉丝会盯着看；拿到最后一张的人还能得到最终赏（ラストワン賞）。",
        "一番くじは日本のコンビニやホビーショップでよく見かける、ハズレなしのくじです（A賞がいちばんレア）。ボードに賞ごとの残り数が出ているのでファンはそれを見て狙い、最後の1枚を引いた人はラストワン賞ももらえます。",
        "이치방쿠지는 일본 편의점과 하비숍에서 흔히 보는 경품 추첨이에요: 꽝이 없어요 (A상이 가장 귀해요). 판에 상마다 남은 개수가 나와서 팬들이 지켜보고, 마지막 한 장을 뽑은 사람은 라스트원상(ラストワン賞)도 받아요.",
        "El Ichiban Kuji es una lotería de premios de las tiendas de conveniencia y de hobby de Japón: todo boleto gana (el A es el más raro). El cartel muestra cuántos quedan de cada premio, y quien saca el último boleto se lleva también el premio Último (ラストワン賞).") },
    { id: "lt-yuzumoto", reviewed: false,
      title: n("譲 and 求: how fans trade", "譲和求：粉丝怎么交换", "譲と求：ファンの交換", "譲와 求: 팬들의 교환 방식", "譲 y 求: cómo intercambian los fans"),
      text: n("Blind-box goods mean doubles, so fans trade. Posts and notes use 譲 (have, to give away) and 求 (want): 「譲：ゴンタ 求：ツバキ」. Trades between strangers are polite and quick: 「交換お願いします！」, swap, 「ありがとうございました！」.",
        "盲盒会抽到重复的，所以粉丝会交换。帖子和便条上用譲（出）和求（求）：「譲：ゴンタ 求：ツバキ」。陌生人之间的交换礼貌又快：「交換お願いします！」，交换，「ありがとうございました！」。",
        "ブラインド商品はダブりが出るので、ファン同士で交換します。投稿やメモでは「譲」（ゆずれるもの）と「求」（ほしいもの）を使います：「譲：ゴンタ 求：ツバキ」。知らない人との交換は丁寧に手早く：「交換お願いします！」→交換→「ありがとうございました！」。",
        "블라인드 굿즈는 중복이 나오니까 팬들끼리 교환해요. 글이나 메모에는 譲(양도)와 求(구함)를 써요: 「譲：ゴンタ 求：ツバキ」. 모르는 사람과의 교환은 정중하고 빠르게: 「交換お願いします！」, 교환, 「ありがとうございました！」.",
        "Los productos sorpresa traen repetidos, así que los fans intercambian. En los mensajes se usa 譲 (tengo, para dar) y 求 (busco): «譲：ゴンタ 求：ツバキ». Entre desconocidos se hace con educación y rápido: «交換お願いします！», cambio, «ありがとうございました！».") },
  ],
  signs: [
    // (the shop's name is on its back wall, drawn with the building)
    { kind: "board", bilingual: true, x: L.x + 174, y: FRONT + 3, z: 40, text: n("Open", "营业中", "営業中", "영업 중", "Abierto") },
    // inside: the new-arrivals board on the back wall; outside: the gacha machines' sign
    { kind: "neon", bilingual: true, x: L.x + 180, y: L.y + 16, z: 54, color: "#ff6ec7", text: n("New arrivals", "新品到货", "新作入荷", "신상 입고", "Novedades") },
    { kind: "board", localOnly: true, x: GACHA_BOX.x + GACHA_BOX.w / 2 + 10, y: GACHA_BOX.y + GACHA_BOX.h, z: 16, text: n("Gacha", "扭蛋", "ガチャガチャ", "가챠", "Gacha") },
    { kind: "board", bilingual: true, x: L.x + 60, y: L.y + 16, z: 54, text: n("Lantern Fox S2 on air", "灯笼狐 第2季热播中", "ちょうパト 第2期 放送中", "초롱 여우 2기 방영 중", "Zorro Farolillo: 2.ª temp.") },
  ],
};
