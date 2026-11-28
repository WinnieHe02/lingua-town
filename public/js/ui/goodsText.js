// Interface text for "Lantern Fox Patrol" goods and 譲/求 trades (in the player's own language).
import { loc } from "../i18n.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const T = {
  collection: n("🗂️ Collection", "🗂️ 收藏册", "🗂️ コレクション", "🗂️ 컬렉션", "🗂️ Colección"),
  tabCards: n("📸 STARMILK photocards", "📸 STARMILK 小卡", "📸 STARMILK トレカ", "📸 STARMILK 포카", "📸 Photocards STARMILK"),
  tabGoods: n("🎐 Lantern Fox Patrol goods", "🎐 灯笼狐巡逻队周边", "🎐 ちょうパトグッズ", "🎐 초롱 여우 굿즈", "🎐 Productos del Zorro Farolillo"),
  goodsCount: n("{n} of {total} collected", "已收集 {n}/{total}", "{total}種中{n}種", "{total}종 중 {n}종 모음", "{n} de {total} conseguidos"),
  goodsEmpty: n("No goods yet: blind boxes and Ichiban Kuji are at Kumomaru Hobby in Little Tokyo.", "还没有周边：盲盒和一番赏在小东京的云丸模玩。", "まだグッズがありません。ブラインド缶バッジと一番くじはリトルトーキョーのくもまるホビーで。", "아직 굿즈가 없어요. 블라인드 캔뱃지와 이치방쿠지는 리틀 도쿄의 쿠모마루 하비에 있어요.", "Aún no tienes productos: las cajas sorpresa y el Ichiban Kuji están en Kumomaru Hobby, en Pequeño Tokio."),
  badges: n("Can badges (缶バッジ)", "徽章（缶バッジ）", "缶バッジ", "캔뱃지 (缶バッジ)", "Chapas (缶バッジ)"),
  kuji: n("Ichiban Kuji prizes", "一番赏奖品", "一番くじの賞", "이치방쿠지 경품", "Premios del Ichiban Kuji"),
  got: n("You got: {good}", "你抽到了：{good}", "ゲット：{good}", "획득: {good}", "Te ha tocado: {good}"),
  secret: n("✨ The SECRET badge! (1 in 12)", "✨ 隐藏款！（1/12）", "✨ シークレット！（12分の1）", "✨ 시크릿! (12분의 1)", "✨ ¡La chapa SECRETA! (1 de 12)"),
  last: n("🏮 You drew the last ticket: the Last One prize is yours too!", "🏮 你抽到了最后一张：最终赏也归你了！", "🏮 最後の1枚！ラストワン賞もゲット！", "🏮 마지막 한 장! 라스트원상도 당신 거예요!", "🏮 ¡Has sacado el último boleto: también te llevas el premio Último!"),
  // trades
  pcTrade: n("🎐 Trade goods (譲/求)", "🎐 交换周边（譲/求）", "🎐 グッズ交換（譲/求）", "🎐 굿즈 교환 (譲/求)", "🎐 Intercambiar productos (譲/求)"),
  tradeTitle: n("🎐 譲/求 trade with {name}", "🎐 和{name}交换周边", "🎐 {name}とグッズ交換", "🎐 {name}님과 굿즈 교환", "🎐 Intercambio con {name}"),
  tradeInvite: n("{name} wants to trade Lantern Fox Patrol goods with you (譲/求).", "{name}想和你交换灯笼狐周边（譲/求）。", "{name}がちょうパトグッズを交換したがっています（譲/求）。", "{name}님이 초롱 여우 굿즈를 교환하고 싶어 해요 (譲/求).", "{name} quiere intercambiar productos del Zorro Farolillo contigo (譲/求)."),
  myGoods: n("Your goods (tap to offer)", "你的周边（点一下就能拿出来换）", "あなたのグッズ（タップで出す）", "내 굿즈 (눌러서 내놓기)", "Tus productos (toca para ofrecer)"),
  needJapanese: n("You're learning Japanese: write at least one message in Japanese (譲・求, 交換お願いします…) to unlock confirming.", "你在学日语：至少用日语发一条消息（譲・求、交換お願いします……），才能确认。", "日本語を勉強中：日本語で1回以上メッセージを送ると確定できます（譲・求、交換お願いします…）。", "일본어를 배우고 있으니 일본어로 메시지를 한 번 이상 보내야 확정할 수 있어요 (譲・求, 交換お願いします…).", "Estás aprendiendo japonés: escribe al menos un mensaje en japonés (譲・求, 交換お願いします…) para poder confirmar."),
  waitJapanese: n("Waiting for {name} to write something in Japanese too (both of you do, for a learner of Japanese to confirm). The phrase buttons help!", "等{name}也用日语写一句（学日语的人要双方都写了日语才能确认）。可以用下面的短语按钮！", "{name}も日本語で何か書くのを待っています（日本語学習者が確定するには、2人とも日本語で書く必要があります）。フレーズボタンが便利！", "{name}님도 일본어로 뭔가 쓰기를 기다리는 중이에요 (일본어 학습자가 확정하려면 두 사람 모두 일본어로 써야 해요). 문구 버튼을 써 보세요!", "Esperando a que {name} también escriba algo en japonés (para que un estudiante de japonés confirme, los dos tenéis que hacerlo). ¡Los botones de frases ayudan!"),
  partnerNeedsYou: n("{name} is learning Japanese: they can only confirm once you've both written in Japanese. Tap a phrase below!", "{name}在学日语：你们俩都用日语写过之后，对方才能确认。点下面的短语就行！", "{name}は日本語を勉強中：2人とも日本語で書いたら確定できます。下のフレーズをタップ！", "{name}님은 일본어를 배우는 중이라 두 사람 모두 일본어로 써야 확정할 수 있어요. 아래 문구를 눌러 보세요!", "{name} aprende japonés: solo puede confirmar cuando los dos hayáis escrito en japonés. ¡Toca una frase de abajo!"),
  theyNeedMessage: n("{name} still has to send a message before they can confirm.", "{name}还需要发一条消息才能确认。", "{name}は確定する前にメッセージを送る必要があります。", "{name}님이 확정하려면 메시지를 보내야 해요.", "{name} todavía tiene que enviar un mensaje para confirmar."),
  phrases: n("Phrases (tap to add):", "短语（点一下加入）：", "フレーズ（タップで入力）：", "문구 (눌러서 넣기):", "Frases (toca para añadir):"),
  done: n("🎉 Trade done! Check your 🗂️ collection.", "🎉 交换成功！去🗂️收藏册看看吧。", "🎉 交換成立！🗂️コレクションを見てみよう。", "🎉 교환 완료! 🗂️ 컬렉션을 확인하세요.", "🎉 ¡Intercambio hecho! Mira tu 🗂️ colección."),
};
export function gt(key, vars = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), T[key] ? loc(T[key]) : key);
}
