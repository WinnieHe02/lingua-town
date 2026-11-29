// Bom Records: a K-pop album store in K-Town, selling STARMILK's new album (shared/kpop.js), with a
// fan-sign table where one member of the group meets fans each day.
//
// Place checklist
// 1. Communication unique to this place: fan talk: asking about stock, the differences between album
//    versions, pre-ordering and asking when it arrives; and (Advanced) a fan-sign, where you get ONE
//    sentence with an idol and should use polite speech (존댓말 in Korean). Fan-culture words
//    (컴백, 최애, 포카…) with usage notes.
// 2. Real-life need or interest hook: interest / motivation hook (K-pop).
// 3. Multiplayer hook: every album holds a random photocard; players trade them, negotiating in chat
//    (learners of Korean must write at least one Korean message first). Queueing together at the fan-sign.
// 4. IP-safe: STARMILK, its members, albums, title track and storyline are fictional (shared/kpop.js);
//    the store is fictional. No real idols, songs, lyrics or logos.
//
// Format: see places/README.md. Photocards and trades: server/photocards.js; the fan-sign queue:
// server/fanSign.js; the browser side: public/js/ui/photocards.js, trade.js, fanSign.js.
import { n } from "./_kit.js";
import { ALBUM, NEXT_ALBUM, STORYLINE } from "../shared/kpop.js";

const p = n;
const coins = c => p(...Array(5).fill(`🪙 ${c}`));

export default {
  id: "albumstore",
  district: "ktown",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Bom Records, a K-pop album store in Koreatown, Los Angeles, USA", culture: "Korean-American fan culture in LA: random photocards in albums, fan-signs, fans trading photocards; prices in US dollars", menuLang: "ko" },
  name: n("Bom Records", "Bom唱片店", "ボム・レコード", "봄 레코드", "Bom Records"),
  groups: ["shop", "!all"],
  building: {
    x: 880, y: -910, w: 220, h: 220, door: 80, doorSide: "south",
    counter: { dx: 112, dy: 96, w: 90, h: 22 },
    floor: "#f6eef8", wall: "#9b5de5", accent: "#f15bb5", sign: "💿",
    style: { wall: "#f7e8f2", trim: "#9b5de5", roof: "#f15bb5", awning: ["#f15bb5", "#ffffff"] },
    decor: false,
  },
  interior: { art: "albumstore", floor: "tiles" },
  dialogue: { art: "albumstore" },
  audio: { music: "ktown", ambience: "indoor" },
  // albums are paid in coins (they're the game's collectibles); each holds a photocard
  handover: { kind: "goods" },
  research: { tags: ["interest", "k-pop"] },
  // the fan-sign table (server/fanSign.js): fans queue south of it, the member sits behind it
  fanSign: { table: { x: 900, y: -790, w: 60, h: 20 }, member: { x: 930, y: -802 }, reach: 60 },
  characters: [
    {
      id: "recordclerk",
      order: 11,
      x: 1000,
      y: -830,
      color: "#9b5de5",
      name: n("Record Store Clerk", "唱片店店员", "レコード店の店員", "음반 가게 직원", "Dependienta de la tienda de discos"),
      voice: { gender: "f", pitch: 1.18, rate: 1.08 },
      look: {
        look: { skin: "light", hair: "bob", hairColor: "blue" },
        outfit: { top: { itemId: "hoodie", color: "pink" }, bottom: { itemId: "trousers", color: "black" } },
        apron: "#9b5de5",
      },
      route: [[155, 82, 8000], [190, 70, 3000], [155, 82, 6000], [125, 78, 3000]],
      persona: {
        roleShort: "record store clerk",
        displayName: n("Jiwoo", "智友", "ジウ", "지우", "Jiwoo"),
        role: "part-time clerk at Bom Records, a small K-pop album store in K-Town, and a huge STARMILK fan (a Milkie)",
        personality: "Excitable and friendly, knows every album version and every photocard by heart, loves helping fans find their bias's card, a little dramatic about comebacks.",
        scene: "You're behind the counter at Bom Records. Album shelves, posters of STARMILK's new comeback everywhere, and a fan-sign table in the corner with a banner.",
        opening: "[A customer walks into the album store.]",
        openingKnown: "[{name} walks into the album store. You recognise them: a fellow fan!]",
        knowledge: `${STORYLINE}
In this store: each version of "${ALBUM.title}" costs 20 coins (one random photocard inside). Pre-orders for "${NEXT_ALBUM.title}" take a 10-coin deposit and arrive ${NEXT_ALBUM.arrives}; you hand over a pre-order slip.
You can't choose which photocard is inside (it's random and sealed). If a customer is short of coins, the till says no.`,
        reference: {
          title: p("Albums", "专辑", "アルバム", "앨범", "Álbumes"),
          items: [
            ...ALBUM.versions.map(v => ({ label: p(...["en", "zh", "ja", "ko", "es"].map(l => `${ALBUM.title} · ${v.name[l]}`)), price: coins(20), note: v.about })),
            { label: p(`Pre-order: ${NEXT_ALBUM.title}`, `预购：${NEXT_ALBUM.title}`, `予約：${NEXT_ALBUM.title}`, `예약 판매: ${NEXT_ALBUM.title}`, `Reserva: ${NEXT_ALBUM.title}`), price: coins(10), note: `deposit; arrives ${NEXT_ALBUM.arrives}` },
          ],
        },
        freeChat: "There is no particular task: chat like an excited fellow fan (the comeback, the members, versions, photocards), and sell them an album if they want one.",
      },
    },
    {
      // Today's STARMILK member at the fan-sign table (server/fanSign.js builds who it is each day).
      // Only reached through the fan-sign queue, like the drive-through's speaker.
      id: "fansign",
      order: 12,
      x: 930,
      y: -802,
      color: "#f15bb5",
      stations: true,
      name: n("STARMILK (fan-sign)", "STARMILK（签售会）", "STARMILK（サイン会）", "스타밀크 (팬사인회)", "STARMILK (firma de discos)"),
      voice: { gender: "f", pitch: 1.2, rate: 1.05 },
      route: [[50, 112, 60000], [52, 112, 60000]],
      persona: {
        roleShort: "K-pop idol at a fan-sign",
        displayName: n("STARMILK", "STARMILK", "STARMILK", "스타밀크", "STARMILK"),
        role: "member of the K-pop group STARMILK, at a fan-sign in Bom Records",
        personality: "Warm and grateful to fans.",
        scene: "You sit at the fan-sign table signing albums; a staff member keeps the line moving.",
        opening: "[The next fan in line steps up to your table.]",
        openingKnown: "[The next fan, {name}, steps up to your table. You remember them from before!]",
        freeChat: "A fan-sign: greet the fan warmly.",
      },
    },
  ],
  tasks: [
    {
      id: "album-stock",
      level: 1,
      goal: n("At Bom Records, ask whether STARMILK's new album \"Paper Comet\" is in stock, and buy one.",
        "在Bom唱片店问问STARMILK的新专辑《Paper Comet》有没有货，然后买一张。",
        "ボム・レコードでSTARMILKの新しいアルバム『Paper Comet』の在庫があるか聞いて、1枚買おう。",
        "봄 레코드에서 스타밀크 새 앨범 <Paper Comet> 재고가 있는지 묻고 한 장 사기.",
        "En Bom Records, pregunta si tienen el nuevo álbum de STARMILK, «Paper Comet», y compra uno."),
      hidden: "The customer will ask whether \"Paper Comet\" is in stock: it is, in three versions. Help them pick one and hand over that album. Complete once you've handed over an album.",
      complications: ["The Midnight version just sold out: only Sunrise and Daydream are left today."],
    },
    {
      id: "album-version",
      level: 2,
      goal: n("Ask how the three versions of \"Paper Comet\" are different, then buy the {version}.",
        "问问《Paper Comet》三个版本有什么不同，然后买{version}。",
        "『Paper Comet』の3つのバージョンの違いを聞いてから、{version}を買おう。",
        "<Paper Comet> 세 가지 버전이 어떻게 다른지 묻고 {version}을 사기.",
        "Pregunta en qué se diferencian las tres versiones de «Paper Comet» y compra la {version}."),
      hidden: "The customer will ask how the versions differ (describe the covers and photobooks) and then buy the {version}. Complete once they've asked and you've handed over that version.",
      vars: { version: ALBUM.versions.map(v => v.name) },
      complications: ["Each album now comes with a free poster while stocks last: mention it.", "A customer before them took the last {version} from the shelf: check the back room (you find one!)."],
    },
    {
      id: "album-preorder",
      level: 2,
      goal: n("Pre-order STARMILK's next album \"Orbit Diary\" and ask when it will arrive.",
        "预购STARMILK的下一张专辑《Orbit Diary》，并问问什么时候到货。",
        "STARMILKの次のアルバム『Orbit Diary』を予約して、いつ届くか聞こう。",
        "스타밀크 다음 앨범 <Orbit Diary>를 예약하고 언제 도착하는지 물어보기.",
        "Reserva el próximo álbum de STARMILK, «Orbit Diary», y pregunta cuándo llega."),
      hidden: `The customer wants to pre-order "${NEXT_ALBUM.title}". The deposit is 10 coins; it arrives ${NEXT_ALBUM.arrives}. Complete once they've asked when it arrives and you've handed over the pre-order slip (item "preorder_slip").`,
      complications: ["Pre-order customers get a special photocard set on release day: mention it."],
    },
    {
      id: "album-bias",
      level: 1,
      outcome: "delivered",
      goal: n("At Bom Records, ask Jiwoo who her favourite STARMILK member is (her 최애), tell her yours, and buy an album.",
        "在Bom唱片店问智友她最喜欢STARMILK的哪位成员（최애），说说你的，然后买一张专辑。",
        "ボム・レコードでジウにSTARMILKの推し（최애）は誰か聞いて、自分の推しも伝えて、アルバムを1枚買おう。",
        "봄 레코드에서 지우에게 스타밀크 최애가 누군지 묻고, 내 최애도 말하고, 앨범 한 장 사기.",
        "En Bom Records, pregúntale a Jiwoo quién es su miembro favorito de STARMILK (su 최애), dile el tuyo y compra un álbum."),
      hidden: "The customer will ask who your 최애 (favourite member) is: answer with real fan feeling and ask theirs. Then help them buy an album. The task is complete once you've talked about your favourites and handed over an album.",
      vars: {},
      complications: ["Your favourite changes halfway through the chat (you can't decide between two members); laugh about it."],
    },
    {
      id: "album-exchange",
      level: 3,
      goal: n("The photocard in the album you bought yesterday at Bom Records is bent. Politely explain and ask whether you can exchange it.",
        "你昨天在Bom唱片店买的专辑里的小卡折了。礼貌地说明情况，问问能不能换。",
        "昨日ボム・レコードで買ったアルバムのトレカが折れていた。ていねいに説明して、交換できるか聞こう。",
        "어제 봄 레코드에서 산 앨범의 포카가 구겨져 있었어요. 정중하게 설명하고 교환할 수 있는지 물어보기.",
        "La photocard del álbum que compraste ayer en Bom Records está doblada. Explícalo con educación y pregunta si se puede cambiar."),
      hidden: "Yesterday the customer bought a STARMILK album; the photocard inside is bent. Store policy: albums can't be exchanged once opened, but a damaged card can be swapped for a random card of the same version from the store's spare box, if they show it. Be sympathetic and polite; ask when they bought it and to see the card. The task is complete once they've explained the problem politely and you've agreed what happens.",
      vars: {},
      complications: ["At first you explain that opened albums can't be returned; only if they explain it's the card that's damaged do you offer the spare-card swap."],
    },
    {
      id: "album-fansign",
      level: 3,
      // done with the member at the fan-sign table, not with the clerk
      npc: "fansign",
      goal: n("Join the fan-sign line at Bom Records and, when it's your turn, say one polite sentence to today's STARMILK member (in Korean: use 존댓말).",
        "在Bom唱片店排队参加签售会，轮到你时，用礼貌的说法对今天的STARMILK成员说一句话（韩语请用敬语 존댓말）。",
        "ボム・レコードのサイン会の列に並び、順番が来たら今日のSTARMILKのメンバーに丁寧な一言を言おう（韓国語なら존댓말で）。",
        "봄 레코드 팬사인회 줄에 서서, 차례가 되면 오늘의 스타밀크 멤버에게 존댓말로 한 문장 말하기.",
        "Haz cola en la firma de discos de Bom Records y, cuando te toque, dile una frase educada al miembro de STARMILK de hoy (en coreano, con 존댓말)."),
      hidden: "A fan-sign: the fan gets ONE sentence. The task is complete if they said it politely (the server checks).",
    },
  ],
  items: [
    ...ALBUM.versions.map(v => ({ id: `album_${v.id}`, coins: 20, photocard: v.id, art: { kind: "album", color: v.color },
      name: n(...["en", "zh", "ja", "ko", "es"].map(l => `${ALBUM.title} (${v.name[l]})`)) })),
    { id: "preorder_slip", coins: 10, art: { kind: "doc", accent: "#9b5de5" },
      name: n(`Pre-order slip: ${NEXT_ALBUM.title}`, `预购单：${NEXT_ALBUM.title}`, `予約票：${NEXT_ALBUM.title}`, `예약증: ${NEXT_ALBUM.title}`, `Resguardo de reserva: ${NEXT_ALBUM.title}`) },
  ],
  expressions: [
    { id: "ko-comeback", lang: "ko", text: "컴백", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("comeback (a group's new release)", "回归（偶像发新专辑）", "カムバック（新曲で活動再開）", "", "comeback (nuevo lanzamiento)"),
      note: n("In K-pop, every new release is a \"comeback\", even if the group never went away.", "在K-pop里，每次发新歌都叫\"回归\"，即使组合一直在活动。", "K-POPでは新曲を出すたびに「カムバ」と言う。休んでいなくても使う。", "", "En el K-pop, cada nuevo lanzamiento es un «comeback», aunque el grupo nunca se fuera.") },
    { id: "ko-choeae", lang: "ko", text: "최애", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("your favourite member (bias)", "最喜欢的成员（本命）", "一番好きなメンバー（推し）", "", "tu miembro favorito (bias)"),
      note: n("최애 = most loved; 차애 = second favourite. \"최애가 누구예요?\" = Who's your bias?", "최애 = 最爱；차애 = 第二喜欢。\"최애가 누구예요?\" = 你本命是谁？", "최애＝一番推し、차애＝二番推し。「최애가 누구예요?」＝推しは誰？", "", "최애 = el favorito; 차애 = el segundo. «최애가 누구예요?» = ¿Quién es tu bias?") },
    { id: "ko-poka", lang: "ko", text: "포카", match: ["포카", "포토카드"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("photocard", "小卡", "トレカ（フォトカード）", "", "photocard (tarjeta con foto)"),
      note: n("Short for 포토카드. Fans trade 포카 to collect their bias: \"포카 교환해요!\"", "포토카드 的缩写。粉丝会交换小卡：\"포카 교환해요!\"（换卡吗！）", "포토카드の略。推しを集めるために交換する：「포카 교환해요!」", "", "Abreviatura de 포토카드. Los fans las intercambian: «포카 교환해요!»") },
    { id: "ko-paenssa", lang: "ko", text: "팬싸", match: ["팬싸", "팬사인회"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("fan-sign event", "签售会", "サイン会", "", "firma de discos"),
      note: n("Short for 팬사인회. Fans speak in 존댓말 to the idol, even when excited.", "팬사인회 的缩写。粉丝对偶像说话要用敬语。", "팬사인회の略。ファンは興奮していてもアイドルに존댓말で話す。", "", "Abreviatura de 팬사인회. Los fans hablan al ídolo con 존댓말.") },
    { id: "ko-albumkkang", lang: "ko", text: "앨범깡", register: "casual", minLevel: 3, reviewed: false,
      meaning: n("unboxing albums (for the photocards)", "拆专辑（为了小卡）", "アルバム開封（トレカ目当て）", "", "abrir álbumes (por las photocards)"),
      note: n("Slang: opening lots of albums to see which photocards you \"pull\".", "俚语：一口气拆很多张专辑，看看抽到哪张小卡。", "スラング：たくさん開けてどのトレカが出るか見ること。", "", "Jerga: abrir muchos álbumes para ver qué photocards te salen.") },
    { id: "en-bias", lang: "en", text: "bias", match: ["bias", "my bias", "your bias"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("", "本命（最喜欢的成员）", "推し（一番好きなメンバー）", "최애 (가장 좋아하는 멤버)", "tu miembro favorito"),
      note: n("", "K-pop粉丝英语：\"Who's your bias?\"。和\"偏见\"的意思无关。", "K-POPファンの英語。「偏見」の意味ではない：\"Who's your bias?\"", "K-pop 팬 영어: \"Who's your bias?\" '편견'이라는 뜻이 아니에요.", "Inglés fan del K-pop: «Who's your bias?». No significa «prejuicio».") },
    { id: "en-pull", lang: "en", text: "pull", match: ["pulled", "pull"], register: "casual", minLevel: 3, reviewed: false,
      meaning: n("", "抽到（某张小卡）", "（トレカを）引く", "(포카를) 뽑다", "que te salga (una photocard)"),
      note: n("", "\"I pulled Soi!\" = 我抽到了素伊的卡！", "\"I pulled Soi!\"＝ソイのトレカが出た！", "\"I pulled Soi!\" = 소이 포카 나왔어!", "«I pulled Soi!» = ¡Me salió Soi!") },
    { id: "zh-benming", lang: "zh", text: "本命", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("your favourite member (bias)", "", "推し", "최애", "tu favorito (bias)"),
      note: n("Chinese fan word: \"你本命是谁？\" = Who's your bias?", "", "中国語のファン用語。「你本命是谁？」＝推しは誰？", "중국 팬들이 쓰는 말: \"你本命是谁？\" = 최애가 누구예요?", "Palabra fan en chino: «你本命是谁？» = ¿Quién es tu bias?") },
    { id: "zh-xiaoka", lang: "zh", text: "小卡", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("photocard", "", "トレカ", "포카", "photocard"),
      note: n("Fans 换小卡 (swap photocards) to collect their bias.", "", "ファンは「换小卡」（トレカ交換）で推しを集める。", "팬들은 \"换小卡\"(포카 교환)로 최애를 모아요.", "Los fans hacen «换小卡» (intercambian photocards).") },
    { id: "ja-oshi", lang: "ja", text: "推し", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("your favourite (bias)", "本命（最喜欢的人）", "", "최애", "tu favorito (bias)"),
      note: n("\"推しは誰？\" = Who's your bias? Used for any fandom, not just K-pop.", "\"推しは誰？\" = 你本命是谁？不只用于K-pop。", "", "\"推しは誰？\" = 최애가 누구예요? K-pop 말고도 써요.", "«推しは誰？» = ¿Quién es tu favorito? Sirve para cualquier fandom.") },
    { id: "ja-toreka", lang: "ja", text: "トレカ", register: "casual", minLevel: 2, reviewed: false,
      meaning: n("photocard (trading card)", "小卡", "", "포카", "photocard"),
      note: n("Short for トレーディングカード. \"トレカ交換しませんか？\" = Want to trade cards?", "トレーディングカード的缩写。\"トレカ交換しませんか？\"=要换卡吗？", "", "トレーディングカード의 줄임말. \"トレカ交換しませんか？\" = 포카 교환할래요?", "Abreviatura de トレーディングカード. «トレカ交換しませんか？» = ¿Cambiamos?") },
    { id: "es-bias", lang: "es", text: "bias", match: ["bias", "mi bias", "tu bias"], register: "casual", minLevel: 2, reviewed: false,
      meaning: n("your favourite member", "本命", "推し", "최애", ""),
      note: n("Spanish-speaking fans borrow the English word: \"¿Quién es tu bias?\"", "西语粉丝直接借用英语：\"¿Quién es tu bias?\"", "スペイン語のファンも英語のまま使う：「¿Quién es tu bias?」", "스페인어권 팬들도 영어 그대로 써요: \"¿Quién es tu bias?\"", "") },
  ],
  cultureTips: [
    { id: "album-versions", firstVisit: true,
      title: n("Why fans buy the same album twice", "为什么粉丝会买好几张同一张专辑", "ファンが同じアルバムを何枚も買う理由", "팬들이 같은 앨범을 여러 장 사는 이유", "Por qué los fans compran el mismo álbum varias veces"),
      text: n("K-pop albums come in several versions (different covers and photobooks), each with a random member photocard inside. Fans buy several to \"pull\" their bias's card and trade the rest, so \"Which version?\" and \"포카 교환해요?\" (trade cards?) are everyday questions here.",
        "K-pop专辑有好几个版本（封面和写真集不同），每张里面随机附一张成员小卡。粉丝会买好几张来抽本命的卡，再把其他的交换掉，所以\"哪个版本？\"和\"포카 교환해요?\"（换卡吗？）在这里很常听到。",
        "K-POPのアルバムは複数のバージョン（ジャケットやフォトブックが違う）があり、中にはランダムでメンバーのトレカが1枚。推しのカードを引くために何枚も買い、残りは交換するので、「どのバージョン？」や「포카 교환해요?」（トレカ交換しませんか）はここでは日常会話です。",
        "K-pop 앨범은 여러 버전(커버와 포토북이 달라요)이 있고, 안에 랜덤으로 멤버 포카가 한 장 들어 있어요. 팬들은 최애 포카를 뽑으려고 여러 장 사고 나머지는 교환해요. 그래서 \"어떤 버전이요?\", \"포카 교환해요?\"는 여기서 흔한 말이에요.",
        "Los álbumes de K-pop tienen varias versiones (portadas y fotolibros distintos), cada una con una photocard aleatoria. Los fans compran varios para conseguir a su bias e intercambian el resto, así que «¿Qué versión?» y «포카 교환해요?» son preguntas de todos los días.") },
    { id: "fansign-manners",
      title: n("Fan-sign manners", "签售会礼仪", "サイン会のマナー", "팬사인회 매너", "Modales en una firma de discos"),
      text: n("At a fan-sign each fan gets a few seconds with the idol. Fans speak politely (존댓말, sentences ending in -요 / -세요 / -습니다) even when excited; idols often answer warmly and a bit casually. Prepare your one sentence while you queue!",
        "签售会上每个粉丝只有几秒钟。粉丝即使很激动也会用敬语（존댓말，句子以 -요 / -세요 / -습니다 结尾）；偶像常常亲切又随意地回应。排队时先准备好你要说的那一句吧！",
        "サイン会ではファン一人につき数秒だけ。興奮していてもファンは丁寧語（존댓말：-요 / -세요 / -습니다 で終わる）で話し、アイドルは温かく少しくだけて答えることが多い。並んでいる間に一言を準備しよう！",
        "팬사인회에서는 팬 한 명당 몇 초밖에 없어요. 팬들은 신나도 존댓말(-요 / -세요 / -습니다)로 말하고, 아이돌은 다정하게 조금 편하게 대답하는 경우가 많아요. 줄 서 있는 동안 한 문장을 준비하세요!",
        "En una firma, cada fan tiene unos segundos con el ídolo. Los fans hablan con educación (존댓말: frases que terminan en -요 / -세요 / -습니다) aunque estén emocionados; los ídolos suelen responder con cariño y algo de confianza. ¡Prepara tu frase mientras haces cola!") },
  ],
  signs: [
    { kind: "neon", bilingual: true, x: 1046, y: -686, z: 40, color: "#f15bb5", text: n("New album: STARMILK", "新专辑：STARMILK", "ニューアルバム：STARMILK", "스타밀크 컴백!", "Nuevo álbum: STARMILK") },
    { kind: "board", bilingual: true, x: 890, y: -768, z: 12, text: n("Fan-sign line", "签售会排队处", "サイン会の列", "팬사인회 줄", "Fila de firmas") },
  ],
};
