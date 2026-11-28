// Interface text for photocards, trades and the fan-sign (in the player's own language).
import { loc } from "../i18n.js";

const T = {
  binder: { en: "📸 Photocards", zh: "📸 小卡", ja: "📸 トレカ", ko: "📸 포토카드", es: "📸 Photocards" },
  binderTitle: { en: "📸 My photocard binder", zh: "📸 我的小卡册", ja: "📸 トレカバインダー", ko: "📸 내 포카 바인더", es: "📸 Mi álbum de photocards" },
  binderEmpty: { en: "No photocards yet. Every album from Bom Records in K-Town has one inside!", zh: "还没有小卡。韩国城Bom唱片店的每张专辑里都有一张！", ja: "まだトレカがありません。コリアタウンのボム・レコードのアルバムに1枚ずつ入っています！", ko: "아직 포카가 없어요. 코리아타운 봄 레코드 앨범마다 한 장씩 들어 있어요!", es: "Aún no tienes photocards. ¡Cada álbum de Bom Records, en K-Town, trae una!" },
  binderCount: { en: "{n} of {total} collected", zh: "已收集 {n} / {total}", ja: "{n} / {total} 枚コレクト", ko: "{total}장 중 {n}장 모음", es: "{n} de {total} conseguidas" },
  got: { en: "You got a photocard: {card}!", zh: "你抽到了小卡：{card}！", ja: "トレカをゲット：{card}！", ko: "포카 획득: {card}!", es: "¡Te salió una photocard: {card}!" },
  signed: { en: "✍️ A signed polaroid from {name}!", zh: "✍️ {name}的签名拍立得！", ja: "✍️ {name}のサイン入りチェキ！", ko: "✍️ {name}의 사인 폴라로이드!", es: "✍️ ¡Una polaroid firmada por {name}!" },
  notPolite: { en: "💡 {name} smiled and signed your album. Tip: next time use polite speech (in Korean, 존댓말: -요 / -세요) to get a signed polaroid.", zh: "💡 {name}笑着给你签了名。小提示：下次用礼貌的说法（韩语用 존댓말：-요 / -세요），就能拿到签名拍立得。", ja: "💡 {name}は笑顔でサインしてくれた。ヒント：次は丁寧な言い方（韓国語なら존댓말：-요 / -세요）でサイン入りチェキをもらおう。", ko: "💡 {name}이(가) 웃으며 사인해 줬어요. 팁: 다음엔 존댓말(-요 / -세요)로 말하면 사인 폴라로이드를 받을 수 있어요.", es: "💡 {name} sonrió y te firmó el álbum. Consejo: la próxima vez usa un registro educado (en coreano, 존댓말: -요 / -세요) para llevarte una polaroid firmada." },
  // fan-sign line
  fsJoin: { en: "✍️ Join the fan-sign line", zh: "✍️ 排队参加签售会", ja: "✍️ サイン会の列に並ぶ", ko: "✍️ 팬사인회 줄 서기", es: "✍️ Hacer cola en la firma" },
  fsWait: { en: "✍️ In line: #{n} (today: {name})", zh: "✍️ 排队中：第{n}位（今天：{name}）", ja: "✍️ 列の{n}番目（今日：{name}）", ko: "✍️ 대기 {n}번 (오늘: {name})", es: "✍️ En la cola: n.º {n} (hoy: {name})" },
  fsTurn: { en: "✍️ Your turn! Talk to {name}", zh: "✍️ 轮到你了！和{name}说话", ja: "✍️ あなたの番！{name}に話しかけよう", ko: "✍️ 차례예요! {name}에게 말하기", es: "✍️ ¡Te toca! Habla con {name}" },
  fsTurnToast: { en: "✍️ It's your turn at the fan-sign!", zh: "✍️ 签售会轮到你了！", ja: "✍️ サイン会、あなたの番です！", ko: "✍️ 팬사인회 차례예요!", es: "✍️ ¡Te toca en la firma!" },
  fsMissed: { en: "You missed your turn at the fan-sign. Join the line again!", zh: "你错过了签售会的顺序，再排一次吧！", ja: "サイン会の順番を逃しました。もう一度並ぼう！", ko: "팬사인회 차례를 놓쳤어요. 다시 줄 서세요!", es: "Se te pasó el turno en la firma. ¡Vuelve a hacer cola!" },
  fsOne: { en: "One sentence only: make it count!", zh: "只能说一句话，好好想想！", ja: "一言だけ。よく考えて！", ko: "딱 한 문장! 잘 준비하세요!", es: "¡Solo una frase: que cuente!" },
  fsQueue: { en: "Join the fan-sign line first (at the table).", zh: "先到桌子旁排队。", ja: "まずテーブルの列に並ぼう。", ko: "먼저 테이블 앞에 줄을 서세요.", es: "Primero haz cola en la mesa." },
  // trades
  pcTrade: { en: "📸 Trade photocards", zh: "📸 换小卡", ja: "📸 トレカ交換", ko: "📸 포카 교환", es: "📸 Intercambiar photocards" },
  tradeTitle: { en: "📸 Trade with {name}", zh: "📸 和{name}换卡", ja: "📸 {name}と交換", ko: "📸 {name}님과 교환", es: "📸 Intercambio con {name}" },
  tradeInvite: { en: "{name} wants to trade photocards with you.", zh: "{name}想和你换小卡。", ja: "{name}がトレカ交換したがっています。", ko: "{name}님이 포카 교환을 원해요.", es: "{name} quiere intercambiar photocards contigo." },
  accept: { en: "Let's trade", zh: "好啊", ja: "交換する", ko: "좋아요", es: "Vale, intercambiemos" },
  decline: { en: "No thanks", zh: "不用了", ja: "やめておく", ko: "괜찮아요", es: "No, gracias" },
  waiting: { en: "Waiting for {name} to accept…", zh: "等待{name}同意……", ja: "{name}の返事を待っています…", ko: "{name}님의 수락을 기다리는 중…", es: "Esperando a que {name} acepte…" },
  myOffer: { en: "You give (tap your cards below)", zh: "你给出（点下面的卡）", ja: "あなたが出す（下のカードをタップ）", ko: "내가 줄 카드 (아래에서 선택)", es: "Tú das (toca tus cartas abajo)" },
  theirOffer: { en: "{name} gives", zh: "{name}给出", ja: "{name}が出す", ko: "{name}님이 줄 카드", es: "{name} da" },
  myCards: { en: "Your cards", zh: "你的卡", ja: "あなたのカード", ko: "내 카드", es: "Tus cartas" },
  nothing: { en: "nothing yet", zh: "还没有", ja: "まだなし", ko: "아직 없음", es: "nada todavía" },
  confirm: { en: "✅ Confirm trade", zh: "✅ 确认交换", ja: "✅ 交換を確定", ko: "✅ 교환 확정", es: "✅ Confirmar" },
  cancel: { en: "Cancel", zh: "取消", ja: "キャンセル", ko: "취소", es: "Cancelar" },
  chatHint: { en: "Talk it over here first…", zh: "先在这里商量……", ja: "まずここで相談しよう…", ko: "먼저 여기서 이야기해요…", es: "Primero habladlo aquí…" },
  needMessage: { en: "Send at least one message to negotiate before confirming.", zh: "确认前请至少发一条消息商量一下。", ja: "確定する前に、少なくとも1回メッセージで相談しよう。", ko: "확정하기 전에 메시지를 한 번 이상 보내서 이야기해요.", es: "Envía al menos un mensaje para negociar antes de confirmar." },
  needKorean: { en: "You're learning Korean: send at least one message in Korean (한국어) to unlock the confirm button.", zh: "你在学韩语：至少用韩语（한국어）发一条消息，才能确认交换。", ja: "韓国語を勉強中なので、韓国語（한국어）で1回以上メッセージを送ると確定できます。", ko: "한국어를 배우고 있으니 한국어로 메시지를 한 번 이상 보내야 확정할 수 있어요.", es: "Estás aprendiendo coreano: envía al menos un mensaje en coreano (한국어) para poder confirmar." },
  theyNeed: { en: "{name} still has to send a message{korean} before they can confirm.", zh: "{name}还需要发一条{korean}消息才能确认。", ja: "{name}は確定する前に{korean}メッセージを送る必要があります。", ko: "{name}님이 확정하려면 {korean}메시지를 보내야 해요.", es: "{name} todavía tiene que enviar un mensaje{korean} para confirmar." },
  inKorean: { en: " in Korean", zh: "韩语", ja: "韓国語で", ko: "한국어 ", es: " en coreano" },
  confirmedMe: { en: "You confirmed. Waiting for {name}…", zh: "你已确认，等待{name}……", ja: "確定しました。{name}を待っています…", ko: "확정했어요. {name}님을 기다리는 중…", es: "Has confirmado. Esperando a {name}…" },
  confirmedThem: { en: "{name} confirmed!", zh: "{name}已确认！", ja: "{name}が確定しました！", ko: "{name}님이 확정했어요!", es: "¡{name} ha confirmado!" },
  done: { en: "🎉 Trade done! Check your binder.", zh: "🎉 交换成功！去看看你的小卡册吧。", ja: "🎉 交換成立！バインダーを見てみよう。", ko: "🎉 교환 완료! 바인더를 확인하세요.", es: "🎉 ¡Intercambio hecho! Mira tu álbum." },
  ended: { en: "The trade ended.", zh: "交换已结束。", ja: "交換は終了しました。", ko: "교환이 끝났어요.", es: "El intercambio ha terminado." },
  busy: { en: "They're already trading with someone.", zh: "对方正在和别人换卡。", ja: "相手はほかの人と交換中です。", ko: "상대가 다른 사람과 교환 중이에요.", es: "Ya está intercambiando con otra persona." },
};

/** Text in the player's own language, with {placeholders} filled. */
export function kt(key, vars = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), T[key] ? loc(T[key]) : key);
}
