// Notice-board missions. Each flyer on the board in Town Square opens a poster (in the language
// the player is learning) with a mission:
//  • lostcat  — find Mango, Mrs. Park's lost orange cat. Ask people around town; Mango is shy,
//               so two helpers together can pick her up at once (alone you have to sit quietly
//               with her for a while). Then bring her home to Mrs. Park. Once a day.
//  • exchange — the language exchange: do a co-op task with another player. Once a day.
//  • room     — the room for rent: becomes a task at Maple Apartments.
// Shared by the server (progress, checks) and the browser (posters, the mission card).

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const CAT_NAME = n("Mango", "芒果", "マンゴー", "망고", "Mango");
export const SOLO_WAIT_S = 15;      // alone: sit still next to Mango this long
export const CAT_SEE = 170;         // Mango shows up when you're this close (map px)
export const CAT_REACH = 70;        // close enough to pick her up
export const TEAM_REACH = 150;      // a second helper this close to Mango = caught at once

// Where Mango hides. "clue" is what townspeople saw (English, for the characters to say in the
// player's language); "area" is the place name for the mission card.
export const CAT_SPOTS = [
  { id: "pond", x: 2120, y: 1075, clue: "she was watching the ducks by the pond in Maple Park", area: n("Maple Park", "枫叶公园", "メープル公園", "메이플 공원", "el Parque Arce") },
  { id: "fountain", x: 1650, y: 1070, clue: "she was napping in the sun near the fountain in Town Square", area: n("Town Square", "市民广场", "町の広場", "마을 광장", "la Plaza del pueblo") },
  { id: "busstop", x: 1470, y: 690, clue: "she was sitting by the bus stop on Main Street, as if waiting for the bus", area: n("the bus stop", "公交站", "バス停", "버스 정류장", "la parada de autobús") },
  { id: "maple", x: 760, y: 1418, clue: "she was walking along Maple Lane, near the houses", area: n("Maple Lane", "枫叶巷", "メープル通り", "메이플 길", "el Callejón Arce") },
  { id: "campus", x: 2340, y: 610, clue: "she was near the Riverside University gate, chasing leaves", area: n("the Riverside University gate", "河畔大学门口", "リバーサイド大学の門", "리버사이드 대학교 정문", "la entrada de la Universidad Riverside") },
  { id: "terrace", x: 1060, y: 380, clue: "she was under the tables outside the Café, hoping for crumbs", area: n("outside the Café", "咖啡馆外面", "カフェの外", "카페 밖", "fuera de la Cafetería") },
  { id: "parkcorner", x: 2330, y: 1240, clue: "she was hiding in the bushes at the far corner of Maple Park", area: n("the corner of Maple Park", "枫叶公园的角落", "メープル公園の隅", "메이플 공원 구석", "la esquina del Parque Arce") },
];

export const MISSIONS = {
  lostcat: {
    icon: "🐱",
    repeat: "daily",
    reward: 30,
    news: "catHome", // a town-wide message when someone brings her home
    badge: { id: "catfriend", emoji: "🐱", name: n("Cat Rescuer", "寻猫小英雄", "ネコの救助隊", "고양이 구조대", "Rescatador de gatos") },
    title: n("Find Mango, the lost cat", "帮忙找回走丢的猫“芒果”", "迷子のネコ「マンゴー」を探そう", "잃어버린 고양이 '망고' 찾기", "Encuentra a Mango, la gata perdida"),
    // the poster, in the language you're learning
    poster: {
      head: n("LOST CAT!", "寻猫启事！", "迷いネコ！", "고양이를 찾아요!", "¡GATA PERDIDA!"),
      lines: [
        n("Her name is Mango. Orange, very friendly.", "她叫芒果，橘色的，很亲人。", "名前はマンゴー。オレンジ色で、とても人なつっこいです。", "이름은 망고예요. 주황색이고 아주 순해요.", "Se llama Mango. Es naranja y muy cariñosa."),
        n("She wears a blue collar with a little bell.", "戴着一个带小铃铛的蓝色项圈。", "小さな鈴のついた青い首輪をしています。", "작은 방울이 달린 파란 목걸이를 하고 있어요.", "Lleva un collar azul con un cascabel."),
        n("She's a bit shy with strangers.", "她见到陌生人有点害羞。", "知らない人には少し人見知りです。", "낯선 사람한테는 조금 수줍어해요.", "Es un poco tímida con los desconocidos."),
        n("If you see her, please bring her to Maple Apartments.", "如果看到她，请把她送回枫叶公寓。", "見かけたら、メープル荘まで連れてきてください。", "보시면 메이플 아파트로 데려다 주세요.", "Si la ves, tráela a los Apartamentos Arce, por favor."),
      ],
      sign: n("— Mrs. Park, Maple Apartments", "—— 朴阿姨，枫叶公寓", "—— パクさん（メープル荘）", "— 박 관리인, 메이플 아파트", "— Sra. Park, Apartamentos Arce"),
      tab: n("Maple Apartments · Mango 🐱", "枫叶公寓 · 芒果 🐱", "メープル荘・マンゴー 🐱", "메이플 아파트 · 망고 🐱", "Apartamentos Arce · Mango 🐱"),
    },
    // how it works, in your own language
    how: n("Ask people around town (in the language you're learning) if they've seen an orange cat. Mango is shy: two helpers next to her can pick her up together. Alone, sit quietly beside her for a while. Then bring her home to Mrs. Park.",
      "用你在学的语言问问镇上的人有没有见过一只橘猫。芒果很害羞：两个人一起在她旁边就能把她抱起来；一个人的话，要在她身边安静地待一会儿。找到后把她送回朴阿姨那里。",
      "学んでいる言葉で、町の人にオレンジ色のネコを見なかったか聞いてみよう。マンゴーは人見知り：2人そろえばすぐ抱っこできるけど、1人ならしばらく静かにそばにいてあげてね。見つけたらパクさんのところへ連れて帰ろう。",
      "배우고 있는 언어로 마을 사람들에게 주황색 고양이를 봤는지 물어보세요. 망고는 수줍음이 많아요: 두 사람이 함께 옆에 있으면 바로 안을 수 있고, 혼자라면 한동안 조용히 옆에 있어 줘야 해요. 찾으면 박 관리인님에게 데려다 주세요.",
      "Pregunta a la gente del pueblo (en el idioma que aprendes) si han visto una gata naranja. Mango es tímida: dos personas a su lado pueden cogerla enseguida; si vas solo, quédate tranquilo a su lado un rato. Luego llévala con la Sra. Park."),
  },
  exchange: {
    icon: "🗣️",
    repeat: "daily",
    reward: 15,
    badge: { id: "exchange", emoji: "🌏", name: n("Exchange Buddy", "语伴达人", "交換パートナー", "언어 교환 친구", "Compañero de intercambio") },
    title: n("Language exchange: practise with another player", "语言交换：和另一位玩家一起练习", "言語交換：ほかのプレイヤーと練習しよう", "언어 교환: 다른 플레이어와 연습하기", "Intercambio de idiomas: practica con otro jugador"),
    poster: {
      head: n("LANGUAGE EXCHANGE", "语言交换", "言語交換", "언어 교환", "INTERCAMBIO DE IDIOMAS"),
      lines: [
        n("Every Friday, 6 pm, at the Café.", "每周五晚上6点，在咖啡馆。", "毎週金曜日18時、カフェで。", "매주 금요일 오후 6시, 카페에서.", "Todos los viernes a las 18:00, en la Cafetería."),
        n("Find a partner who speaks the language you're learning.", "找一个会说你在学的语言的伙伴。", "あなたが学んでいる言葉を話すパートナーを見つけよう。", "내가 배우는 언어를 하는 파트너를 찾아요.", "Busca a alguien que hable el idioma que aprendes."),
        n("Help each other: half the time in each language.", "互相帮助：两种语言各说一半时间。", "お互いに助け合おう：半分ずつそれぞれの言葉で。", "서로 도와요: 반은 이 언어, 반은 저 언어로.", "Ayudaos: la mitad del tiempo en cada idioma."),
        n("Everyone is welcome. Mistakes are welcome too!", "欢迎所有人，也欢迎犯错！", "誰でも歓迎。間違いも大歓迎！", "누구나 환영해요. 실수도 환영!", "Todos sois bienvenidos. ¡Los errores también!"),
      ],
      sign: n("— Riverside Language Club", "—— 河畔语言俱乐部", "—— リバーサイド語学クラブ", "— 리버사이드 언어 클럽", "— Club de Idiomas Riverside"),
      tab: n("Fri 6 pm · Café 🗣️", "周五6点 · 咖啡馆 🗣️", "金18時・カフェ 🗣️", "금 6시 · 카페 🗣️", "Vie 18:00 · Cafetería 🗣️"),
    },
    how: n("Click (or tap) another player and choose 🤝 Co-op task. Finish one together and you both earn a bonus.",
      "点一下另一位玩家，选择“🤝 合作任务”。一起完成一个，你们都能得到奖励。",
      "ほかのプレイヤーをクリック（タップ）して「🤝 協力タスク」を選ぼう。一緒に1つクリアすると2人ともボーナス。",
      "다른 플레이어를 클릭(탭)하고 '🤝 협동 과제'를 고르세요. 함께 하나를 끝내면 둘 다 보너스를 받아요.",
      "Haz clic (o toca) en otro jugador y elige 🤝 Tarea en equipo. Si termináis una juntos, los dos ganáis un extra."),
  },
  room: {
    icon: "🏠",
    repeat: "once",
    reward: 0,
    title: n("Ask about the room for rent", "去问问出租的房间", "空き部屋について聞いてみよう", "빈방에 대해 물어보기", "Pregunta por la habitación en alquiler"),
    poster: {
      head: n("ROOM FOR RENT", "有房出租", "空き部屋あり", "방 있어요", "SE ALQUILA HABITACIÓN"),
      lines: [
        n("Sunny room, 10 minutes from the university.", "阳光充足，离大学只要10分钟。", "日当たり良好、大学まで10分。", "햇빛 잘 드는 방, 대학교까지 10분.", "Habitación luminosa, a 10 minutos de la universidad."),
        n("Furnished. Quiet building. Students welcome.", "带家具，楼里很安静，欢迎学生。", "家具付き。静かな建物。学生歓迎。", "가구 있음. 조용한 건물. 학생 환영.", "Amueblada. Edificio tranquilo. Estudiantes bienvenidos."),
        n("Ask Mrs. Park at Maple Apartments.", "请到枫叶公寓找朴阿姨。", "メープル荘のパクさんまで。", "메이플 아파트의 박 관리인님에게 문의하세요.", "Pregunta por la Sra. Park en los Apartamentos Arce."),
      ],
      sign: n("— Maple Apartments", "—— 枫叶公寓", "—— メープル荘", "— 메이플 아파트", "— Apartamentos Arce"),
      tab: n("Maple Apartments 🏠", "枫叶公寓 🏠", "メープル荘 🏠", "메이플 아파트 🏠", "Apartamentos Arce 🏠"),
    },
    how: n("Go to Maple Apartments and ask Mrs. Park how much the room is and how big it is. It's added to your tasks.",
      "去枫叶公寓问朴阿姨房间多少钱、有多大。这个会加到你的任务里。",
      "メープル荘へ行って、パクさんに部屋の家賃と広さを聞いてみよう。タスクに追加されます。",
      "메이플 아파트에 가서 박 관리인님에게 방값과 크기를 물어보세요. 할 일에 추가돼요.",
      "Ve a los Apartamentos Arce y pregúntale a la Sra. Park cuánto cuesta y qué tamaño tiene. Se añade a tus tareas."),
    taskTemplate: "apt-view",
  },
};

export const MISSION_IDS = Object.keys(MISSIONS);
/** Badges from missions (id -> emoji), for name tags. */
export const MISSION_BADGES = Object.fromEntries(Object.values(MISSIONS).filter(m => m.badge).map(m => [m.badge.id, m.badge.emoji]));
