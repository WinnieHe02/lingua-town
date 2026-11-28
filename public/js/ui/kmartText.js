// Interface text for Dalbit 24, the convenience store (in the player's own language).
import { loc } from "../i18n.js";

const T = {
  shelf: { en: "🛒 Look at the {shelf}", zh: "🛒 看看{shelf}", ja: "🛒 {shelf}を見る", ko: "🛒 {shelf} 보기", es: "🛒 Mirar el {shelf}" },
  corner: { en: "♨️ Hot water & microwave", zh: "♨️ 热水机和微波炉", ja: "♨️ お湯と電子レンジ", ko: "♨️ 온수기와 전자레인지", es: "♨️ Agua caliente y microondas" },
  basket: { en: "🧺 {n}", zh: "🧺 {n}", ja: "🧺 {n}", ko: "🧺 {n}", es: "🧺 {n}" },
  basketTitle: { en: "🧺 My basket", zh: "🧺 我的购物篮", ja: "🧺 買い物かご", ko: "🧺 내 장바구니", es: "🧺 Mi cesta" },
  basketEmpty: { en: "Your basket is empty. Take things off the shelves!", zh: "购物篮是空的。去货架上拿东西吧！", ja: "かごは空です。棚から取ろう！", ko: "장바구니가 비어 있어요. 진열대에서 골라 보세요!", es: "Tu cesta está vacía. ¡Coge cosas de los estantes!" },
  basketHint: { en: "Bring it to the till and talk to the clerk to pay.", zh: "拿到收银台，和店员说话结账。", ja: "レジに持って行って、店員と話して払おう。", ko: "계산대로 가져가서 직원에게 말해 계산하세요.", es: "Llévalo a la caja y habla con el dependiente para pagar." },
  subtotal: { en: "With 1+1: {total} (+ bag if you want one: {bag})", zh: "算上买一送一：{total}（要袋子再加{bag}）", ja: "1+1込み：{total}（袋が必要なら+{bag}）", ko: "1+1 적용: {total} (봉투 필요하면 +{bag})", es: "Con el 1+1: {total} (+ bolsa si la quieres: {bag})" },
  oddDeal: { en: "1+1: take one more {item}, it's free!", zh: "买一送一：再拿一个{item}，免费！", ja: "1+1：{item}をもう1つどうぞ、無料！", ko: "1+1: {item} 하나 더 가져가세요, 무료예요!", es: "1+1: ¡coge otro {item}, es gratis!" },
  add: { en: "Add", zh: "放进篮子", ja: "かごへ", ko: "담기", es: "Añadir" },
  remove: { en: "Put back", zh: "放回去", ja: "戻す", ko: "되돌리기", es: "Devolver" },
  full: { en: "Your basket is full.", zh: "购物篮满了。", ja: "かごがいっぱいです。", ko: "장바구니가 꽉 찼어요.", es: "Tu cesta está llena." },
  far: { en: "Go a little closer.", zh: "再走近一点。", ja: "もう少し近づこう。", ko: "조금 더 가까이 가세요.", es: "Acércate un poco más." },
  putBack: { en: "You left the store, so the basket went back on the shelves (pay at the till first!).", zh: "你离开了商店，篮子里的东西都放回货架了（先去收银台结账！）。", ja: "店を出たので、かごの中身は棚に戻しました（先にレジで払おう！）。", ko: "가게를 나가서 장바구니 물건은 다시 진열대로 돌아갔어요 (먼저 계산하세요!).", es: "Saliste de la tienda y la cesta volvió a los estantes (¡paga primero en la caja!)." },
  pour: { en: "♨️ Pour hot water", zh: "♨️ 加热水", ja: "♨️ お湯を入れる", ko: "♨️ 뜨거운 물 붓기", es: "♨️ Echar agua caliente" },
  heat: { en: "📡 Microwave it", zh: "📡 用微波炉加热", ja: "📡 レンジで温める", ko: "📡 전자레인지에 데우기", es: "📡 Calentar en el microondas" },
  nothingToCook: { en: "Buy a cup ramyeon or a lunchbox at the till first, then make it here.", zh: "先去收银台买杯面或便当，再来这里做。", ja: "先にレジでカップラーメンかお弁当を買ってから、ここで作ろう。", ko: "먼저 계산대에서 컵라면이나 도시락을 사고 여기서 만드세요.", es: "Compra primero un ramyeon de vaso o una fiambrera en la caja y prepáralo aquí." },
  cooking: { en: "⏳ {item}: {s}s", zh: "⏳ {item}：还要{s}秒", ja: "⏳ {item}：あと{s}秒", ko: "⏳ {item}: {s}초", es: "⏳ {item}: {s} s" },
  ready: { en: "🍜 {item} is ready! Eat it at the window counter (🎒 Bag).", zh: "🍜 {item}好了！去窗边吧台吃吧（🎒 背包）。", ja: "🍜 {item}ができた！窓際のカウンターで食べよう（🎒 バッグ）。", ko: "🍜 {item} 다 됐어요! 창가 테이블에서 드세요 (🎒 가방).", es: "🍜 ¡{item} está listo! Cómelo en la barra de la ventana (🎒 Bolsa)." },
  notReady: { en: "Still crunchy! Wait {s} more seconds.", zh: "面还硬着呢！再等{s}秒。", ja: "まだかたい！あと{s}秒待とう。", ko: "아직 꼬들꼬들해요! {s}초만 더 기다리세요.", es: "¡Todavía está duro! Espera {s} segundos más." },
  together: { en: "🍜 You're eating together with {name}!", zh: "🍜 你和{name}一起吃！", ja: "🍜 {name}と一緒に食べています！", ko: "🍜 {name}님과 같이 먹고 있어요!", es: "🍜 ¡Estás comiendo con {name}!" },
  gift: { en: "🎁 {name} gave you: {item}", zh: "🎁 {name}送给你：{item}", ja: "🎁 {name}からもらった：{item}", ko: "🎁 {name}님이 줬어요: {item}", es: "🎁 {name} te ha dado: {item}" },
  share: { en: "🎁 Give to {name}", zh: "🎁 送给{name}", ja: "🎁 {name}にあげる", ko: "🎁 {name}님에게 주기", es: "🎁 Dar a {name}" },
  shared: { en: "🎁 You gave it to {name}!", zh: "🎁 送给{name}了！", ja: "🎁 {name}にあげた！", ko: "🎁 {name}님에게 줬어요!", es: "🎁 ¡Se lo has dado a {name}!" },
  bagYes: { en: "🛍️ Packed in a bag (bags cost extra).", zh: "🛍️ 装进了袋子（袋子另外收费）。", ja: "🛍️ 袋に入れてもらった（袋は有料）。", ko: "🛍️ 봉투에 담았어요 (봉투는 유료).", es: "🛍️ Metido en una bolsa (la bolsa se paga)." },
  bagNo: { en: "🤲 No bag: you carry everything in your hands.", zh: "🤲 没要袋子：全都用手拿着。", ja: "🤲 袋なし：全部手で持つ。", ko: "🤲 봉투 없이 손에 들고 가요.", es: "🤲 Sin bolsa: lo llevas todo en las manos." },
  free: { en: "🎉 1+1: {item} for free!", zh: "🎉 买一送一：{item}免费！", ja: "🎉 1+1：{item}が無料！", ko: "🎉 1+1: {item} 무료!", es: "🎉 1+1: ¡{item} gratis!" },
  receiptKept: { en: "🧾 Receipt in your bag.", zh: "🧾 小票在背包里。", ja: "🧾 レシートはバッグに。", ko: "🧾 영수증은 가방에 있어요.", es: "🧾 El tique está en tu bolsa." },
  receiptTossed: { en: "🧾 The clerk threw the receipt away for you.", zh: "🧾 店员帮你把小票扔掉了。", ja: "🧾 店員がレシートを捨ててくれた。", ko: "🧾 직원이 영수증을 버려 줬어요.", es: "🧾 El dependiente te ha tirado el tique." },
  fixed: { en: "🧾 Reprinted with the 1+1 discount. Well spotted!", zh: "🧾 重新打印了，算上了买一送一。眼力真好！", ja: "🧾 1+1割引で再発行。よく気づいたね！", ko: "🧾 1+1 할인으로 재발행했어요. 잘 찾았어요!", es: "🧾 Reimpreso con el descuento 1+1. ¡Bien visto!" },
};

/** Text in the player's own language, with {placeholders} filled. */
export function mt(key, vars = {}) {
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), T[key] ? loc(T[key]) : key);
}
