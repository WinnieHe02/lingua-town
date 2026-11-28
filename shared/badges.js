// Badges: what they're called, the one-line story you see when you earn one, and a vague hint while
// it's still locked. Earned badges are saved per player (player.badges, with dates in
// player.badgeDates); a player can pick one to show next to their name tag (player.shownBadge:
// a badge id, "" for none, unset for "my newest one"). Shared by the server and the browser.
import { FW_BADGE } from "./firstWeek.js";
import { MISSIONS } from "./missions.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const BADGES = [
  {
    id: "firststep", emoji: "🌟", colors: ["#ffd166", "#f4a259"],
    name: n("First Words", "第一句话", "はじめの一言", "첫마디", "Primeras palabras"),
    story: n("You finished your first task in town: someone understood you!", "你在小镇完成了第一个任务：有人听懂你了！", "町で初めてのタスクをクリア。ちゃんと伝わったね！", "마을에서 첫 과제를 끝냈어요. 말이 통했어요!", "Terminaste tu primera tarea en el pueblo: ¡alguien te entendió!"),
    hint: n("Everyone starts somewhere…", "万事开头难……", "誰にでも最初の一歩がある…", "누구에게나 시작이 있어요…", "Todo el mundo empieza por algo…"),
  },
  {
    id: FW_BADGE.id, emoji: FW_BADGE.emoji, colors: ["#7bd389", "#3f8f5a"], name: FW_BADGE.name,
    story: n("A phone, a bank account, a home and a friendly face: you're settled in.", "手机、银行账户、住处，还有一张熟悉的面孔：你安顿下来了。", "携帯、銀行口座、住まい、そして顔見知り。新生活が始まった。", "휴대폰, 은행 계좌, 집, 그리고 아는 얼굴. 이제 정착했어요.", "Un móvil, una cuenta, un hogar y una cara amiga: ya estás instalado."),
    hint: n("For newcomers who make it through their first week.", "给熬过第一周的新人。", "最初の1週間を乗り切った新入りに。", "첫 주를 잘 보낸 새내기에게.", "Para quien supera su primera semana."),
  },
  {
    id: MISSIONS.lostcat.badge.id, emoji: MISSIONS.lostcat.badge.emoji, colors: ["#ffb86b", "#d1495b"], name: MISSIONS.lostcat.badge.name,
    story: n("You brought Mango the cat home to Mrs. Park. The whole town heard about it!", "你把猫咪芒果送回了朴阿姨身边，全镇都知道了！", "ネコのマンゴーをパクさんのもとへ連れて帰った。町中のうわさに！", "고양이 망고를 박 관리인님께 데려다 줬어요. 온 마을이 알아요!", "Llevaste a la gata Mango a casa de la Sra. Park. ¡Todo el pueblo se enteró!"),
    hint: n("Someone in town is missing a furry friend…", "镇上有人丢了一个毛茸茸的朋友……", "町の誰かが、もふもふの友だちを探している…", "마을의 누군가가 털복숭이 친구를 찾고 있어요…", "Alguien del pueblo ha perdido a un amigo peludo…"),
  },
  {
    id: MISSIONS.exchange.badge.id, emoji: MISSIONS.exchange.badge.emoji, colors: ["#5ec8e5", "#3d6bb3"], name: MISSIONS.exchange.badge.name,
    story: n("You practised together with another player: half in each language.", "你和另一位玩家一起练习：两种语言各一半。", "ほかのプレイヤーと一緒に練習した。半分ずつ、それぞれの言葉で。", "다른 플레이어와 함께 연습했어요. 반은 이 언어, 반은 저 언어로.", "Practicaste con otro jugador: mitad en cada idioma."),
    hint: n("Check the notice board in the Town Square for a club…", "看看市民广场布告栏上的俱乐部……", "町の広場の掲示板に、あるクラブのお知らせが…", "마을 광장 게시판에 어떤 모임 안내가 있어요…", "Mira el tablón de la Plaza del pueblo: hay un club…"),
  },
  {
    id: "trader", emoji: "🃏", colors: ["#f4a6d7", "#c39bff"],
    name: n("Card Trader", "换卡达人", "トレーダー", "포카 교환러", "Intercambiador de cartas"),
    story: n("You swapped photocards with another fan for the first time!", "你完成了第一次小卡交换！", "初めてのトレカ交換、成立！", "첫 포토카드 교환 성공!", "¡Tu primer intercambio de fotocartas!"),
    hint: n("Fans in K-Town swap something small and shiny…", "韩国城的粉丝们在交换一些亮晶晶的小东西……", "コリアタウンのファンたちが、小さくてキラキラした物を交換している…", "코리아타운 팬들이 작고 반짝이는 걸 교환해요…", "Los fans del Barrio coreano intercambian algo pequeño y brillante…"),
  },
];
export const badgeById = id => BADGES.find(b => b.id === id) || null;

/** The badge a player shows on their name tag (or null): their pick, else their newest one. */
export function shownBadgeOf(player) {
  const owned = (player?.badges || []).filter(id => badgeById(id));
  if (player?.shownBadge === "") return null;
  if (player?.shownBadge && owned.includes(player.shownBadge)) return player.shownBadge;
  const dates = player?.badgeDates || {};
  return owned.sort((a, b) => (dates[b] || 0) - (dates[a] || 0))[0] || null;
}
