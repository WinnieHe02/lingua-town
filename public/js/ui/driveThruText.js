// Interface text for the drive-through (in the player's own language).
import { loc } from "../i18n.js";

const T = {
  borrow: { en: "🚗 Borrow a car", zh: "🚗 借一辆车", ja: "🚗 車を借りる", ko: "🚗 차 빌리기", es: "🚗 Coger un coche" },
  park: { en: "🅿️ Park and get out", zh: "🅿️ 停车下车", ja: "🅿️ 車を停めて降りる", ko: "🅿️ 주차하고 내리기", es: "🅿️ Aparcar y bajar" },
  speaker: { en: "🔊 Order at the speaker", zh: "🔊 在话筒点单", ja: "🔊 スピーカーで注文", ko: "🔊 스피커에서 주문", es: "🔊 Pedir por el altavoz" },
  speakerFoot: { en: "🔊 Talk into the speaker", zh: "🔊 对着话筒说话", ja: "🔊 スピーカーに話しかける", ko: "🔊 스피커에 말하기", es: "🔊 Hablar por el altavoz" },
  window: { en: "🪟 Pull up to the window", zh: "🪟 开到取餐窗口", ja: "🪟 窓口へ進む", ko: "🪟 창구로 가기", es: "🪟 Avanzar a la ventanilla" },
  windowFoot: { en: "🪟 Walk up to the window", zh: "🪟 走到窗口", ja: "🪟 窓口に歩いて行く", ko: "🪟 걸어서 창구로 가기", es: "🪟 Ir a pie a la ventanilla" },
  getOut: { en: "Get out of the car first.", zh: "先下车吧。", ja: "先に車を降りよう。", ko: "먼저 차에서 내리세요.", es: "Primero bájate del coche." },
  lotOnly: { en: "The car stays in the drive-through lot. Park it to walk around town.", zh: "车只能在得来速停车场里开。要逛小镇的话先停车。", ja: "車はドライブスルーの敷地内だけ。町を歩くなら車を停めよう。", ko: "차는 드라이브 스루 안에서만 탈 수 있어요. 마을을 걸으려면 주차하세요.", es: "El coche no sale del autoservicio. Apárcalo para pasear por el pueblo." },
  honk: { en: "📯 Beep beep! The car behind you is waiting.", zh: "📯 嘀嘀！后面的车在等你。", ja: "📯 プップー！後ろの車が待っています。", ko: "📯 빵빵! 뒤차가 기다리고 있어요.", es: "📯 ¡Pi, pi! El coche de detrás está esperando." },
  queueSetting: { en: "🚗 Drive-through queue (cars behind you, horns)", zh: "🚗 得来速排队（后面的车、喇叭声）", ja: "🚗 ドライブスルーの行列（後ろの車・クラクション）", ko: "🚗 드라이브 스루 대기 줄 (뒤차, 경적)", es: "🚗 Cola del autoservicio (coches detrás, bocinas)" },
};

export const dtText = key => (T[key] ? loc(T[key]) : key);
