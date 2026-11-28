// Town events: rain (comes and goes by the hour), Lunar New Year and Thanksgiving (by the calendar).
// Shared by the server (which events are on, the characters' hidden instructions) and the browser
// (banner, decorations). FORCE_EVENTS on the server can switch any of them on for a demo.

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const EVENTS = {
  rain: {
    emoji: "🌧️",
    name: n("A rainy hour", "下雨了", "雨の時間", "비 오는 시간", "Llueve"),
    blurb: n("It's raining in town. Characters notice the weather: a chance to talk about it.",
      "镇上下雨了。大家都会聊到天气，正好练练怎么说。",
      "町に雨が降っています。みんな天気の話をするので、練習のチャンス。",
      "마을에 비가 와요. 다들 날씨 이야기를 하니 연습할 기회예요.",
      "Llueve en el pueblo. Todos hablan del tiempo: buena ocasión para practicar."),
  },
  lunar_new_year: {
    emoji: "🧧",
    name: n("Lunar New Year", "春节", "旧正月", "설날", "Año Nuevo Lunar"),
    blurb: n("Red lanterns, couplets and New Year greetings all over town.",
      "满街红灯笼、春联，到处都是拜年的祝福。",
      "赤いちょうちんや対聯が飾られ、新年のあいさつがあふれています。",
      "빨간 등불과 대련이 걸리고, 새해 인사가 가득해요.",
      "Farolillos rojos, pareados y felicitaciones de Año Nuevo por todo el pueblo."),
  },
  thanksgiving: {
    emoji: "🦃",
    name: n("Thanksgiving week", "感恩节周", "感謝祭の週", "추수감사절 주간", "Semana de Acción de Gracias"),
    blurb: n("Pumpkins, autumn leaves and holiday plans: everyone is talking about the long weekend.",
      "南瓜、落叶和假期计划：大家都在聊这个长周末。",
      "かぼちゃ、落ち葉、休みの予定。みんな連休の話をしています。",
      "호박, 낙엽, 연휴 계획: 다들 긴 주말 이야기를 해요.",
      "Calabazas, hojas de otoño y planes: todo el mundo habla del puente."),
  },
};
export const EVENT_IDS = Object.keys(EVENTS);

// Lunar New Year's Day (month is 1-based). The season runs from 3 days before to the Lantern Festival.
const LNY = { 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23] };
const DAY = 86_400_000;
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function lunarNewYear(now) {
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    const [m, d] = LNY[y] || [];
    if (!m) continue;
    const day = new Date(y, m - 1, d).getTime(), t = midnight(now).getTime();
    if (t >= day - 3 * DAY && t <= day + 14 * DAY) return true;
  }
  return false;
}

// Thanksgiving (US): the 4th Thursday of November; "Thanksgiving week" runs from the Monday before to the Sunday after.
function thanksgiving(now) {
  const y = now.getFullYear();
  const first = new Date(y, 10, 1);
  const thursday = new Date(y, 10, 1 + ((4 - first.getDay() + 7) % 7) + 21).getTime();
  const t = midnight(now).getTime();
  return t >= thursday - 3 * DAY && t <= thursday + 3 * DAY;
}

// Rain: about one hour in four, the same for everyone (a hash of the date and hour).
function raining(now) {
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 4 === 0;
}

/** Which events are on at this moment. forced: ids to switch on regardless ("all" for every one). */
export function activeEvents(now = new Date(), forced = []) {
  const on = new Set(forced.includes("all") ? EVENT_IDS : forced.filter(id => EVENTS[id]));
  if (raining(now)) on.add("rain");
  if (lunarNewYear(now)) on.add("lunar_new_year");
  if (thanksgiving(now)) on.add("thanksgiving");
  return EVENT_IDS.filter(id => on.has(id));
}
