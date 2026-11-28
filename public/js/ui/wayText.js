// Interface text (in the player's own language) for the town map, "I'm lost", the Town residents
// page, badges and town news.
import { loc } from "../i18n.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

const T = {
  map: n("🗺️ Map", "🗺️ 地图", "🗺️ 地図", "🗺️ 지도", "🗺️ Mapa"),
  mapTitle: n("🗺️ Town map", "🗺️ 小镇地图", "🗺️ 町の地図", "🗺️ 마을 지도", "🗺️ Mapa del pueblo"),
  mapNote: n("Names are in the language you're learning, with yours underneath. Press M to open or close.", "地名用你在学的语言写，下面是你的母语。按 M 打开或关闭。", "地名は学んでいる言葉で、下に自分の言葉。M キーで開閉。", "이름은 배우는 언어로, 아래에 모국어로 써 있어요. M 키로 열고 닫아요.", "Los nombres están en el idioma que aprendes, con el tuyo debajo. Pulsa M para abrir o cerrar."),
  mapNoteTouch: n("Names are in the language you're learning, with yours underneath.", "地名用你在学的语言写，下面是你的母语。", "地名は学んでいる言葉で、下に自分の言葉。", "이름은 배우는 언어로, 아래에 모국어로 써 있어요.", "Los nombres están en el idioma que aprendes, con el tuyo debajo."),
  mapAway: n("🚇 {place}: you get there by subway (the stairs on Main Street, at the corner of Maple Park).", "🚇 {place}：坐地铁去（地铁口在大街上，枫叶公园的拐角）。", "🚇 {place}：地下鉄で行けます（入口は大通り、メープル公園の角）。", "🚇 {place}: 지하철로 가요 (입구는 큰길, 메이플 공원 모퉁이에 있어요).", "🚇 {place}: se llega en metro (la entrada está en la Calle Mayor, en la esquina del parque Arce)."),
  mapAwayTown: n("🚇 {place}: take the subway back from the station here.", "🚇 {place}：从这里的地铁站坐车回去。", "🚇 {place}：ここの駅から地下鉄で戻れます。", "🚇 {place}: 여기 역에서 지하철을 타고 돌아가요.", "🚇 {place}: vuelve en metro desde la estación de aquí."),
  you: n("You", "你", "あなた", "나", "Tú"),
  goal: n("Your task: {place}", "你的任务：{place}", "タスクの場所：{place}", "할 일 장소: {place}", "Tu tarea: {place}"),
  noGoal: n("No task with a place right now. Tap a task to see where it is.", "现在没有需要去某个地方的任务。点一下任务就能看到在哪里。", "今は場所のあるタスクがありません。タスクをタップすると場所がわかります。", "지금은 장소가 있는 할 일이 없어요. 할 일을 누르면 위치가 보여요.", "Ahora no tienes ninguna tarea con lugar. Toca una tarea para ver dónde es."),
  lost: n("🧭 I'm lost", "🧭 我迷路了", "🧭 迷子かも", "🧭 길을 잃었어요", "🧭 Me he perdido"),
  lostShown: n("🧭 Follow the arrow at your feet to {place}. Or ask someone the way: the characters give directions in the language you're learning.", "🧭 跟着脚下的箭头去{place}。也可以问问路：镇上的人会用你在学的语言指路。", "🧭 足元の矢印について行くと{place}。道を聞いてもいいよ：町の人は学んでいる言葉で教えてくれます。", "🧭 발밑의 화살표를 따라 {place}(으)로 가세요. 길을 물어봐도 돼요: 마을 사람들이 배우는 언어로 알려 줘요.", "🧭 Sigue la flecha a tus pies hasta {place}. O pregunta el camino: la gente te lo explica en el idioma que aprendes."),
  lostNoGoal: n("🧭 Open the map (M) to see where everything is, or ask Tom at the bus stop the way.", "🧭 打开地图（M）看看各个地方在哪里，或者去公交站问问汤姆怎么走。", "🧭 地図（M）を開くと場所がわかるよ。バス停のトムに道を聞いてもいい。", "🧭 지도(M)를 열어 위치를 보거나, 버스 정류장의 톰에게 길을 물어보세요.", "🧭 Abre el mapa (M) para ver dónde está todo, o pregúntale el camino a Tomás en la parada."),
  autoHint: n("🧭 Need a hand? A little arrow at your feet points to {place}.", "🧭 需要帮忙吗？脚下的小箭头指向{place}。", "🧭 お手伝い？足元の小さな矢印が{place}を指しています。", "🧭 도움이 필요해요? 발밑의 작은 화살표가 {place}을(를) 가리켜요.", "🧭 ¿Te echo una mano? Una flechita a tus pies señala {place}."),
  arrived: n("📍 You're there: {place}", "📍 到了：{place}", "📍 着いた：{place}", "📍 도착: {place}", "📍 Ya estás: {place}"),
  // Town residents (Notebook)
  residents: n("🏘️ Town residents", "🏘️ 小镇居民", "🏘️ 町の人たち", "🏘️ 마을 주민", "🏘️ Vecinos"),
  residentsNote: n("The people you've met in town. Talk to them more and they'll get to know you.", "你在镇上认识的人。多和他们聊聊，他们会越来越了解你。", "町で出会った人たち。話すほど、あなたのことを覚えてくれます。", "마을에서 만난 사람들이에요. 더 이야기할수록 나를 더 알게 돼요.", "La gente que has conocido en el pueblo. Habla más con ellos y te irán conociendo."),
  metCount: n("{n} of {total} met", "已认识 {n}/{total}", "{total}人中{n}人と出会った", "{total}명 중 {n}명 만남", "{n} de {total} conocidos"),
  unknown: n("Someone you haven't met", "还没见过的人", "まだ会っていない人", "아직 못 만난 사람", "Alguien a quien no conoces"),
  hintNear: n("Somewhere near {place}…", "好像在{place}附近……", "{place}のあたりにいるらしい…", "{place} 근처 어딘가에…", "En algún lugar cerca de {place}…"),
  hintDistrict: n("Somewhere in {place}…", "好像在{place}的某个地方……", "{place}のどこかにいるらしい…", "{place} 어딘가에…", "En algún lugar de {place}…"),
  showMap: n("📍 On the map", "📍 在地图上看", "📍 地図で見る", "📍 지도에서 보기", "📍 En el mapa"),
  stage: {
    stranger: n("You've said hello once", "你们打过一次招呼", "一度あいさつした", "한 번 인사했어요", "Os habéis saludado una vez"),
    acquaintance: n("Knows your name", "记得你的名字", "名前を覚えてくれた", "내 이름을 알아요", "Sabe cómo te llamas"),
    regular: n("Knows your name and treats you like a regular", "记得你的名字，把你当熟客", "名前を覚えていて、常連として迎えてくれる", "내 이름을 알고 단골처럼 대해 줘요", "Sabe tu nombre y te trata como a un cliente habitual"),
    friend: n("A friend: shares stories about their life with you", "朋友：会和你聊自己的生活", "友だち：自分の話をしてくれる", "친구: 자기 이야기를 들려줘요", "Un amigo: te cuenta cosas de su vida"),
  },
  favour: n("You did them a favour", "你帮过他们一个忙", "頼みごとを手伝ってあげた", "부탁을 들어줬어요", "Le hiciste un favor"),
  gift: n("Gave you a present", "送过你礼物", "プレゼントをくれた", "선물을 줬어요", "Te hizo un regalo"),
  // badges
  badges: n("🏅 Badges", "🏅 徽章", "🏅 バッジ", "🏅 배지", "🏅 Insignias"),
  profileTab: n("👤 Profile", "👤 个人资料", "👤 プロフィール", "👤 프로필", "👤 Perfil"),
  newBadge: n("New badge!", "获得新徽章！", "新しいバッジ！", "새 배지!", "¡Nueva insignia!"),
  earnedOn: n("Earned {date}", "{date}获得", "{date}に獲得", "{date} 획득", "Conseguida el {date}"),
  locked: n("Locked", "未解锁", "未獲得", "잠김", "Bloqueada"),
  showIt: n("Show on my name tag", "显示在我的名牌上", "名札に表示する", "이름표에 달기", "Mostrar en mi nombre"),
  shown: n("✓ On your name tag", "✓ 正显示在名牌上", "✓ 名札に表示中", "✓ 이름표에 달려 있어요", "✓ En tu nombre"),
  hideBadge: n("Show no badge", "不显示徽章", "バッジを表示しない", "배지 안 달기", "No mostrar ninguna"),
  ok: n("Yay!", "太好了！", "やった！", "좋아요!", "¡Genial!"),
  badgesNote: n("Pick one badge to show next to your name. Other players can tap it.", "选一个徽章显示在名字旁边，其他玩家可以点开看。", "名前の横に表示するバッジを1つ選ぼう。ほかのプレイヤーがタップできます。", "이름 옆에 달 배지를 하나 고르세요. 다른 플레이어가 눌러 볼 수 있어요.", "Elige una insignia para mostrar junto a tu nombre. Otros jugadores pueden tocarla."),
  badgeOf: n("{name}'s badge", "{name}的徽章", "{name}さんのバッジ", "{name}님의 배지", "Insignia de {name}"),
  // town news
  catHome: n("🐱 {name} brought Mango the cat home to Mrs. Park!", "🐱 {name}把猫咪芒果送回了朴阿姨家！", "🐱 {name}さんがネコのマンゴーをパクさんのところへ連れて帰りました！", "🐱 {name}님이 고양이 망고를 박 관리인님께 데려다 줬어요!", "🐱 ¡{name} ha llevado a la gata Mango a casa de la Sra. Park!"),
  catHomeTeam: n("🐱 {name} and {with} brought Mango the cat home to Mrs. Park!", "🐱 {name}和{with}把猫咪芒果送回了朴阿姨家！", "🐱 {name}さんと{with}さんがネコのマンゴーをパクさんのところへ連れて帰りました！", "🐱 {name}님과 {with}님이 고양이 망고를 박 관리인님께 데려다 줬어요!", "🐱 ¡{name} y {with} han llevado a la gata Mango a casa de la Sra. Park!"),
};

/** Text in the player's own language, with {placeholders} filled. */
export function wt(key, vars = {}) {
  const v = key.split(".").reduce((o, k) => o?.[k], T);
  return Object.entries(vars).reduce((s, [k, x]) => s.replaceAll(`{${k}}`, x), v ? loc(v) : key);
}
