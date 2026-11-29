// Bus 12 stop (Main Street)
//
// Place checklist
// 1. Communication unique to this place: Asking a stranger for directions and bus information, small talk while waiting.
// 2. Real-life need or interest hook: Real-life need.
// 3. Multiplayer hook: Players meet at the bus stop in the square where everyone spawns.
// 4. IP-safe: Yes: fictional town and bus lines. The hints to the new district (a Korean BBQ poster, a
//    billboard for "Lantern Fox Patrol", a K-Town sign) are fictional too: an original cartoon fox, no real
//    series, studio, restaurant or logo.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "street",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Main Street and its bus stop, in a neighbourhood of Los Angeles, USA", culture: "American street life: city buses (pay by card or exact cash), crosswalks, people happy to give directions", menuLang: "en" },
  name: n("Main Street", "大街", "大通り", "큰길", "Calle Mayor"),
  groups: [],
  building: null,
  interior: null,
  dialogue: { art: "street", counter: false },
  audio: { music: "town", ambience: "street", outdoor: true },
  research: { tags: ["survival", "directions"] },
  characters: [
    {
      id: "tourist",
      order: 3,
      x: 1530,
      y: 696,
      color: "#2a9d8f",
      hat: "#e9c46a",
      name: n("Passerby", "路人", "通行人", "행인", "Vecino"),
      voice: { gender: "m", pitch: 0.95, rate: 1 },
      look: {
        look: { skin: "tan", hair: "short", hairColor: "blonde" },
        outfit: {
          top: { itemId: "hoodie", color: "green" },
          bottom: { itemId: "shorts", color: "khaki" },
          hat: { itemId: "cap", color: "yellow" },
        },
      },
      persona: {
        roleShort: "local",
        displayName: n("Tom", "汤姆", "トム", "톰", "Tomás"),
        role: "friendly local waiting at the Bus 12 stop on Main Street, who knows the town well",
        personality: "Relaxed, helpful and a bit talkative; likes giving tips about the town.",
        scene: "You're sitting at the bus stop with a coffee, waiting for Bus 12 to go home: you live near the end of the line, past the train station, and you're in no hurry. If someone asks where you're going, that's your answer.",
        opening: "[Someone walks up to you at the bus stop.]",
        openingKnown: "[{name} walks up to you at the bus stop. You recognise them.]",
        knowledge: `Town map (use it for directions; say place names exactly as in the "Names in town" list below, in the language you're speaking).
Directions start at the Bus 12 stop, on the corner of Main Street and Station Road, at the edge of the Town Square,
facing the crossroads (north). Main Street runs left (west) to right (east); Station Road goes straight ahead (north)
and back behind the square (south). Use left / right / straight / cross the street, and landmarks.
- Café: cross Station Road and walk left along Main Street; it's on your right, the building with tables outside. About 1 minute.
- Restaurant: left along Main Street, past the café; the last building on your right. About 2 minutes.
- Matcha House: cross Main Street and turn right; the first building on your left. About 1 minute.
- Clothing Store: right along Main Street, past Matcha House, on your left. About 2 minutes.
- Riverside University: right along Main Street to the very end of the street; the big brick gate with a clock. About 3 minutes.
- Town Square: right behind the bus stop, with the fountain in the middle (the evening market is held here).
- Maple Park: walk through the Town Square, past the fountain; the park with the duck pond is on the other side. About 2 minutes.
- Post Office: cross Station Road, then walk down Station Road (away from Main Street); it's the first building on your right. About 1 minute.
- Bank & Phone Store: the same way, the next building on your right, just after the post office. About 2 minutes.
- Maple Apartments: walk down Station Road to Maple Lane, turn right; the apartments are on your right. About 3 minutes.
- K-Town: straight ahead up Station Road and through the red gate at the end: a small Korean neighbourhood (an album store called Bom Records, the Dalbit 24 convenience store, street food, karaoke). About 1 minute.
- Little Tokyo: a Japanese neighbourhood you can only reach by subway. The subway entrance (Subway (Town Square)) is on this side of Main Street: walk right (east) along Main Street, past the Town Square; the stairs down are at the corner of Maple Park. About 1 minute. Buy a ticket at the machine; the ride takes a few minutes.
- Tacos El Colibrí (a Mexican taco truck): cross Main Street and turn right; it's parked on the corner in front of Matcha House.
- Maple Drive Coffee (a drive-through coffee place): walk through the Town Square past the fountain; it's just behind the square. You order from a car there (they lend you one at the parking spot).
- Library (outside the town centre, not on the town map): left along Main Street, past the restaurant and out of the town centre; it's the big brick building on the right. About 8 minutes.
- Supermarket (not on the town map): left along Main Street, past the library, on the left. About 10 minutes; or Bus 12, one stop.
- Train station: Bus 12 from this stop, 6 stops, about 20 minutes; buses every 10 minutes. Walking takes 40 minutes.
- Museum: Bus 5 (from this same stop, the other line on the sign), 4 stops, about 15 minutes; buses every 15 minutes. Or walk 25 minutes.
- Airport: Bus 12 to the train station (20 min), then the Airport Express train (30 min). About 1 hour total.
- Tickets: the fare is on the bus stop sign; pay by card or exact cash on the bus.`,
        reference: {
          title: n("Bus stop sign", "公交站牌", "バス停の案内", "버스 정류장 안내판", "Parada de autobús"),
          items: [
            {
              label: n("Bus 12", "12路", "12番バス", "12번 버스", "Autobús 12"),
              price: n("every 10 min", "每10分钟一班", "10分おき", "10분마다", "cada 10 min"),
              note: "to the train station",
            },
            {
              label: n("Bus 5 (same stop)", "5路（同一站台）", "5番バス（同じバス停）", "5번 버스 (같은 정류장)", "Autobús 5 (misma parada)"),
              price: n("every 15 min", "每15分钟一班", "15分おき", "15분마다", "cada 15 min"),
              note: "to the museum",
            },
            {
              label: n("Fare", "票价", "運賃", "요금", "Billete"),
              price: n("$2.50", "2元", "¥230", "1,500원", "1,50 €"),
              note: "",
            },
          ],
        },
        freeChat: "There is no particular task: chat like a friendly local at the bus stop (weather, the town, tips).",
      },
    },
  ],
  tasks: [
    {
      id: "street-directions",
      level: 1,
      goal: n("Ask the person at the bus stop how to get to the {place}.", "问公交站的人怎么去{place}。", "バス停にいる人に{place}への行き方を聞こう。", "버스 정류장에 있는 사람에게 {place} 가는 길 물어보기.", "Pregunta a la persona de la parada cómo ir hasta {place}."),
      hidden: "The player wants to get to the {place}. Give simple directions from where you're standing, using the town map: left / right / straight on, cross the street, and a landmark or two. The task is complete once they've asked and understood the way (e.g. they repeat it back or thank you).",
      opening: "[Someone walks up to you at the bus stop.]",
      vars: {
        place: [
          n("library", "图书馆", "図書館", "도서관", "la biblioteca"),
          n("post office", "邮局", "郵便局", "우체국", "la oficina de correos"),
          n("park", "公园", "公園", "공원", "el parque"),
          n("Maple Apartments", "枫叶公寓", "メープル荘", "메이플 아파트", "los Apartamentos Arce"),
          n("Matcha House", "抹茶屋", "抹茶処", "말차 하우스", "la Casa del Matcha"),
          n("Bank & Phone Store", "银行和手机店", "銀行＆携帯ショップ", "은행 & 휴대폰 매장", "el Banco y tienda de móviles"),
        ],
      },
      complications: [
        "You're not 100% sure at first; think aloud, then give the right directions.",
        "The usual road is closed for construction today; mention a small detour.",
      ],
    },
    {
      id: "street-bus",
      level: 2,
      goal: n("Find out which bus goes to the {place} and how long it takes.", "问清楚去{place}坐哪路公交车，要多长时间。", "{place}へ行くのは何番のバスで、どれくらいかかるか聞こう。", "{place}에 가는 버스 번호와 걸리는 시간 알아보기.", "Averigua qué autobús va hasta {place} y cuánto tarda."),
      hidden: "The player wants to go to the {place} by bus. Use the bus information in the town map. The task is complete once they know BOTH which bus to take and roughly how long the trip takes.",
      opening: "[Someone walks up to you at the bus stop.]",
      vars: {
        place: [
          n("train station", "火车站", "駅", "기차역", "la estación de tren"),
          n("museum", "博物馆", "博物館", "박물관", "el museo"),
          n("airport", "机场", "空港", "공항", "el aeropuerto"),
        ],
      },
      complications: [
        "The bus they need is running late today (about 15 minutes); mention it.",
        "You need to change buses for this trip; explain the transfer.",
      ],
    },
    {
      id: "street-help-tourist",
      level: 3,
      goal: n("Role reversal: a lost tourist needs help getting to the {place}. Give them directions.", "角色互换：一位迷路的游客想去{place}。请给他指路。", "役割交代：道に迷った観光客が{place}に行きたがっている。道を教えてあげよう。", "역할 바꾸기: 길을 잃은 관광객이 {place}에 가려고 해요. 길을 알려 주세요.", "Cambio de papeles: un turista perdido quiere ir hasta {place}. Explícale cómo llegar."),
      hidden: "ROLE REVERSAL: in this task YOU are a lost tourist who has just arrived in town with a suitcase, and the player is a local. You want to get to the {place} but don't know the way. Ask the player for help, ask follow-up questions like a real tourist (how far? which bus? is it walkable?), and get a bit confused if their directions are unclear. Use the town map to judge whether their directions make sense; gently question wrong directions. Ask at most one or two follow-up questions in total, and only ones a local could reasonably answer. The task is complete as soon as the player has given you a route that would actually get you there (e.g. which bus to take, or which way to walk): thank them warmly and set task_complete.",
      role: "lost tourist who just arrived in town, holding a map upside down and dragging a suitcase",
      opening: "[You are a lost tourist. You see a local person nearby and decide to ask them for help.]",
      vars: {
        place: [
          n("museum", "博物馆", "博物館", "박물관", "el museo"),
          n("train station", "火车站", "駅", "기차역", "la estación de tren"),
          n("Corner Café", "街角咖啡馆", "コーナーカフェ", "코너 카페", "la Cafetería de la Esquina"),
          n("Maple Park", "枫叶公园", "メープル公園", "메이플 공원", "el Parque Arce"),
          n("post office", "邮局", "郵便局", "우체국", "la oficina de correos"),
        ],
      },
      complications: [
        "You only have a big suitcase and don't want to walk far; ask about a bus.",
        "You mishear the first instruction and repeat it back wrong; see if the player corrects you.",
      ],
    },
    {
      id: "fw-campus",
      level: 1,
      quest: "firstweek",
      goal: n("Ask the person at the bus stop how to get to Riverside University campus.", "问问公交站的人怎么去河畔大学校园。", "バス停の人に、リバーサイド大学のキャンパスへの行き方を聞こう。", "버스 정류장에 있는 사람에게 리버사이드 대학교 캠퍼스 가는 길을 물어보세요.", "Pregunta a la persona de la parada cómo llegar al campus de la Universidad Riverside."),
      hidden: "The player is a new student who wants to get to the Riverside University campus. The way, from the bus stop: turn right and walk along Main Street, past Matcha House and the clothing store, to the very end of the street; the big brick gate with a clock is the campus entrance. About 3 minutes on foot; no bus needed. The task is complete once they've asked and understood the way (e.g. they repeat it back or thank you).",
    },
  ],
  items: [],
  expressions: [],
  cultureTips: [],
  // a billboard at the north edge of the Town Square, facing Main Street (public/js/isoTown.js → PROP_ART.billboard)
  props: [{ art: "billboard", x: 1620, y: 700, w: 90, h: 8 }],
  signs: [
    // hints that something new is up the road: the district behind the gateway (Milestone 4)
    { kind: "street", x: 1256, y: 330, z: 64, text: n("K-Town →", "韩国城 →", "コリアタウン →", "코리아타운 →", "Barrio coreano →") },
    { kind: "board", x: 1665, y: 740, z: 158, text: n("Lantern Fox Patrol · Season 2 · New episodes every Friday", "《灯笼狐巡逻队》第二季 · 每周五更新", "『ランタンきつね巡回隊』シーズン2・毎週金曜更新", "<랜턴 여우 순찰대> 시즌 2 · 매주 금요일 새 에피소드", "Patrulla Zorro Farol · Temporada 2 · Nuevos episodios cada viernes") },
    { kind: "board", x: 1590, y: 672, z: 26, text: n("Korean BBQ · All you can eat · K-Town", "韩式烤肉 · 自助畅吃 · 韩国城", "韓国焼肉・食べ放題・コリアタウン", "한국식 고기구이 · 무한리필 · 코리아타운", "Barbacoa coreana · Libre · Barrio coreano") },
    {
      kind: "board",
      x: 1330,
      y: 652,
      z: 50,
      text: n("Bus 12 → Train Station · every 10 min", "12路 → 火车站 · 每10分钟一班", "12番バス → 駅・10分おき", "12번 버스 → 기차역 · 10분마다", "Bus 12 → Estación · cada 10 min"),
    },
  ],
};
