// Tsukimidō: a small Japanese sweets (wagashi) shop on Sakura Street in Little Tokyo. You can't go in
// (yet): Mrs. Mori, who runs it, is usually out front sweeping and chatting with the neighbours.
//
// Place checklist
// 1. Communication unique to this place: chatting with a neighbourhood shopkeeper and asking your way
//    round Little Tokyo; she code-switches (a few Japanese words in your target language) or, for
//    learners of Japanese, speaks only Japanese.
// 2. Real-life need or interest hook: survival hook (directions, reading shop signs like 準備中) and
//    interest hook (Japanese sweets, the neighbourhood's shops).
// 3. Multiplayer hook: the first person you meet when friends ride over together; she points
//    everyone to the same places.
// 4. IP-safe: the shop, its name and Mrs. Mori are fictional. No real brands or logos.
//
// Format: see places/README.md.
import { n } from "./_kit.js";
import { WAGASHI_LOT as W, NORTH_FRONT } from "../shared/littletokyo.js";
const SPOT = { x: W.x + W.w + 10, y: NORTH_FRONT + 18 }; // where Mrs. Mori sweeps: on the street, at the right corner of her shop

export default {
  id: "wagashi",
  district: "littletokyo",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "Tsukimidō, a Japanese sweets (wagashi) shop on Sakura Street in Little Tokyo, Los Angeles, USA", culture: "a Japanese-American neighbourhood: shop signs like 準備中 / 営業中, seasonal Japanese sweets, a shrine at the end of the street", menuLang: "ja" },
  name: n("Tsukimidō sweets", "月见堂点心铺", "和菓子 月見堂", "화과자 츠키미도", "Dulcería Tsukimidō"),
  groups: ["!all"],
  // the shopfront and the bit of street in front of it
  area: { x: W.x - 10, y: W.y, w: W.w + 20, h: W.h + 50 },
  building: null,
  interior: null,
  dialogue: { art: "ltstreet", counter: false },
  audio: { music: "littletokyo", ambience: "street", outdoor: true },
  research: { tags: ["survival", "directions", "district"] },
  props: [
    { art: "shopfront", ...W, wall: "#f3e6cf", roof: "#5a4632", noren: "#3d5a99", solid: true, group: "wagashi" },
  ],
  characters: [
    {
      id: "wagashi",
      order: 14,
      x: SPOT.x,
      y: SPOT.y,
      color: "#3d5a99",
      name: n("Shop Owner", "店主", "店主", "가게 주인", "Dueña de la tienda"),
      voice: { gender: "f", pitch: 0.95, rate: 0.95 },
      look: {
        look: { skin: "light", hair: "bun", hairColor: "#8a8a8a" },
        outfit: { top: { itemId: "tee", color: "sky" }, bottom: { itemId: "trousers", color: "black" } },
        apron: "#3d5a99",
      },
      // (outside a building, a route is in map coordinates) sweeping the street in front of her shop, right of the door
      route: [[SPOT.x, SPOT.y, 7000], [SPOT.x - 14, SPOT.y - 2, 4000], [SPOT.x, SPOT.y, 6000], [SPOT.x + 14, SPOT.y - 1, 3000]],
      persona: {
        roleShort: "shopkeeper",
        displayName: n("Mrs. Mori", "森太太", "森さん", "모리 씨", "la Sra. Mori"),
        role: "owner of Tsukimidō, a small Japanese sweets (wagashi) shop on Sakura Street in Little Tokyo, who has lived in the neighbourhood for forty years",
        personality: "Warm, chatty and a little nosy, like a neighbourhood grandmother; proud of Little Tokyo and happy to show newcomers around; gently teases young people who look lost.",
        scene: "You're sweeping the sidewalk in front of your shop with a bamboo broom before opening. A noren curtain hangs over the door; the shop opens a little later today.",
        opening: "[Someone walks up to you in front of your sweets shop.]",
        openingKnown: "[{name} walks up to you in front of your sweets shop. You recognise them.]",
        knowledge: `Little Tokyo (use it for directions; say place names exactly as in the "Names in town" list below, in the language you're speaking).
You're sweeping the street in front of your small shop, on the north side of Sakura Street, near the west end. Sakura Street is Little Tokyo's shopping street (商店街): it runs left (west) to right (east), with shops on both sides, from the station to the shrine; red lanterns hang across it.
- Little Tokyo station (the subway back to the Town Square): to the left (west), at the very start of the street, just past the さくら通り商店街 arch; the stairs down are on this side. The ride back costs 2 coins with a ticket from the machine, or tap a transit card.
- Hoshimaru Ramen: on this side, to the right (east), past the greengrocer and the pharmacy: the big shop with the red lanterns. Kenta, the chef, came from Fukuoka; his tonkotsu is famous. You buy a ticket at the meal-ticket machine (食券機) first: it stands outside the shop, just left of its door.
- The vending machines: on this side, just after the ramen shop. "つめた〜い" (blue) means cold drinks, "あったか〜い" (red) hot ones.
- Kumomaru Hobby (an anime goods store): on this side, right after the vending machines: the blue shop with the three gacha machines out front. Young people queue there for "Lantern Fox Patrol" goods and trade little can badges outside; Mika, who works there, is very sweet.
- Izakaya Tanuki (a Japanese pub): on this side, a little further east, past the coffee shop; it only opens in the evening.
- Sakura Shrine: at the far east end of the street (about ten seconds' walk), through the red torii gate. You bow twice, clap twice, and bow once.
- Across the street there are small shops too (a bakery, a coin laundry, a taiyaki stand, a florist, a tofu shop…) and a bench to rest on; they're fine to mention, but you can't send anyone into them.
- The rest of town (the Town Square, K-Town, the shops on Main Street) is only reachable by subway from here.
About your own shop: you sell wagashi (Japanese sweets): dorayaki, daifuku, dango and seasonal ones (sakura mochi in spring). Today you're not open yet, so you can't sell anything; tell them to come back another day.`,
        freeChat: "There is no particular task: chat like a friendly neighbourhood shopkeeper (Little Tokyo, its shops, the shrine, the season, Japanese sweets), and give directions if asked.",
      },
    },
  ],
  tasks: [],
  items: [],
  expressions: [],
  cultureTips: [
    { id: "lt-junbichu", firstVisit: true, reviewed: false,
      title: n("準備中 and 営業中 on the door", "门上的「準備中」和「営業中」", "入口の「準備中」と「営業中」", "문에 걸린 「準備中」와 「営業中」", "準備中 y 営業中 en la puerta"),
      text: n("Japanese shops hang a little sign on the door: 営業中 (eigyō-chū, \"open\") or 準備中 (junbi-chū, \"getting ready\", so closed for now). Restaurants often close between lunch and dinner with 準備中 up. A noren curtain over the door usually means the shop is open; it's taken in at closing time.",
        "日本的店会在门口挂一块小牌子：営業中（营业中）或準備中（准备中，也就是暂时没开门）。很多餐馆午饭和晚饭之间会挂上「準備中」休息。门口挂着布帘（暖帘）一般表示在营业，打烊时会收进去。",
        "日本のお店は入口に小さな札をかけます。「営業中」か「準備中」（まだ開いていない）。飲食店はランチとディナーの間に「準備中」になることがよくあります。のれんが出ていれば営業中のしるしで、閉店のときにしまいます。",
        "일본 가게는 문에 작은 팻말을 걸어요: 営業中(에이교추, \"영업 중\") 또는 準備中(준비추, \"준비 중\", 즉 아직 안 열었어요). 식당은 점심과 저녁 사이에 準備中를 걸고 쉬는 경우가 많아요. 문 위에 노렌(천 가림막)이 걸려 있으면 보통 영업 중이고, 문 닫을 때 걷어요.",
        "Las tiendas japonesas cuelgan un cartelito en la puerta: 営業中 (eigyō-chū, \"abierto\") o 準備中 (junbi-chū, \"preparando\", o sea, cerrado por ahora). Muchos restaurantes cierran entre la comida y la cena con 準備中 puesto. Una cortina noren sobre la puerta suele indicar que está abierto; se recoge al cerrar.") },
  ],
  signs: [
    { kind: "sign", localOnly: true, x: W.x + W.w * 0.55, y: NORTH_FRONT + 6, z: 14, group: "wagashi", text: n("Tsukimidō sweets", "月见堂点心", "和菓子 月見堂", "츠키미도 화과자", "Dulces Tsukimidō") },
    { kind: "board", localOnly: true, x: W.x + W.w * 0.3, y: NORTH_FRONT + 6, z: 46, group: "wagashi", text: n("Closed (getting ready)", "准备中", "準備中", "준비 중", "Cerrado (preparando)") },
  ],
};
