// The subway: the only way to Little Tokyo (K-Town stays walk-in through its gate: a research
// comparison of the two kinds of transition). Shared by the server (checks: where you are, your
// ticket, coins; moving you at the end of the ride) and the browser (the ticket machine, the ride).
//
// A ride: walk up to a station entrance → the ticket machine, in the language you're learning
// (buy a ticket: pick where you're going; or tap a transit card) → board → a few seconds on the
// train with the station announcement → arrive (title card, the district's music).
import { DISTRICTS } from "./places.js";
import { LT_STATION } from "./littletokyo.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const TICKET_COINS = 2;   // one ride
export const CARD_COINS = 8;     // a transit card: tap and ride as often as you like
export const RIDE_MS = 6500;     // the in-train scene
export const REACH = 90;         // how close to the entrance you must be
export const TICKET_TTL_MS = 3 * 60_000;

/** Stations you can ride between. `entrance`: where you use the machine; `exit`: where you come out. */
export const STATIONS = {
  riverside: {
    id: "riverside", place: "subway", district: "main",
    entrance: { x: 2010, y: 712 }, exit: { x: 2010, y: 752 },
    name: n("Town Square", "市民广场", "町の広場", "마을 광장", "Plaza del pueblo"),
  },
  littletokyo: {
    id: "littletokyo", place: "ltstation", district: "littletokyo",
    entrance: LT_STATION.entrance, exit: LT_STATION.exit, // (shared/littletokyo.js)
    name: DISTRICTS.littletokyo.name,
  },
};
/** Stops on other lines: on the machine as wrong answers ("this train doesn't go there"). */
export const OTHER_STOPS = [
  { id: "airport", name: n("Airport", "机场", "空港", "공항", "Aeropuerto") },
  { id: "central", name: n("Central Station", "中央车站", "中央駅", "중앙역", "Estación Central") },
  { id: "stadium", name: n("Stadium", "体育场", "スタジアム", "경기장", "Estadio") },
];
export const stationAt = (x, y) => Object.values(STATIONS).find(s => Math.hypot(s.entrance.x - x, s.entrance.y - y) <= REACH) || null;
/** Where the train from a station goes (two stops, one line). */
export const otherEnd = id => Object.values(STATIONS).find(s => s.id !== id);

// The machine and the train speak the language you're learning (every word can be tapped).
export const MACHINE = {
  title: n("Ticket machine", "售票机", "券売機", "승차권 발매기", "Máquina de billetes"),
  pick: n("Ticket or card?", "买票还是刷卡？", "きっぷ・ICカード", "승차권 / 교통카드", "¿Billete o tarjeta?"),
  ticket: n("Ticket", "车票", "きっぷ", "승차권", "Billete"),
  card: n("Transit card", "交通卡", "ICカード", "교통카드", "Tarjeta de transporte"),
  buyCard: n("Buy a transit card: ride as much as you like", "购买交通卡：随便坐", "ICカードを買う：乗り放題", "교통카드 구입: 무제한 승차", "Comprar tarjeta: viajes ilimitados"),
  where: n("Where are you going?", "您要去哪里？", "どちらまで行きますか？", "어디까지 가세요?", "¿Adónde va?"),
  otherLine: n("This train doesn't go there. Please choose again.", "本线路不到这一站，请重新选择。", "この電車はそこへ行きません。もう一度選んでください。", "이 열차는 그 역에 가지 않습니다. 다시 선택해 주세요.", "Este tren no va allí. Vuelva a elegir, por favor."),
  fare: n("Fare", "票价", "運賃", "운임", "Tarifa"),
  pay: n("Pay", "付款", "支払う", "결제", "Pagar"),
  printed: n("Here is your ticket. Thank you!", "请取票，谢谢！", "きっぷをお取りください。ありがとうございました。", "승차권을 받으세요. 감사합니다!", "Aquí tiene su billete. ¡Gracias!"),
  tap: n("Please touch your card here", "请刷卡", "タッチしてください", "카드를 대 주세요", "Acerque su tarjeta"),
  tapped: n("Card OK. Have a nice trip!", "刷卡成功，祝您旅途愉快！", "ピッ！いってらっしゃい！", "삑! 좋은 여행 되세요!", "¡Tarjeta válida! ¡Buen viaje!"),
  board: n("Board the train", "上车", "電車に乗る", "열차 타기", "Subir al tren"),
  noCoins: n("Not enough money.", "余额不足。", "お金が足りません。", "돈이 부족합니다.", "No tiene suficiente dinero."),
};
/** The announcement on the train, and when the doors open. */
export const ANNOUNCE = {
  nextShort: n("Next", "下一站", "次は", "이번 역", "Próxima"),
  next: n("The next station is {station}. The doors on the left side will open.", "下一站，{station}。请从左侧车门下车。", "次は、{station}です。お出口は左側です。", "이번 역은 {station}입니다. 내리실 문은 왼쪽입니다.", "Próxima estación: {station}. Las puertas se abrirán por el lado izquierdo."),
  arrive: n("{station}. Thank you for riding with us.", "{station}到了。感谢您的乘坐。", "{station}です。ご乗車ありがとうございました。", "{station}입니다. 이용해 주셔서 감사합니다.", "{station}. Gracias por viajar con nosotros."),
};
