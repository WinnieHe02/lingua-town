// Post Office
//
// Place checklist
// 1. Communication unique to this place: Forms, addresses, parcel rules, postage choices (express / registered), what you can't send.
// 2. Real-life need or interest hook: Real-life need.
// 3. Multiplayer hook: Co-op tasks; sending things for each other.
// 4. IP-safe: Yes: fictional post office, no real postal service branding.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "post",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "a US post office in Los Angeles, USA", culture: "American post-office customs: queue at the counter, the clerk weighs parcels, customs forms for parcels abroad, tracking numbers, stamps (Forever stamps for letters)", menuLang: "en" },
  name: n("Post Office", "邮局", "郵便局", "우체국", "Correos"),
  groups: ["shop"],
  building: {
    x: 700,
    y: 780,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "east",
    doorAt: 200,
    floor: "#fbf0dd",
    wall: "#c8553d",
    accent: "#f0a35e",
    sign: "📮",
  },
  interior: { art: "post", floor: "tiles" },
  dialogue: { art: "post" },
  audio: { music: "town", ambience: "indoor" },
  handover: { kind: "post" },
  research: { tags: ["survival", "admin"] },
  characters: [
    {
      id: "postal",
      order: 5,
      x: 890,
      y: 865,
      color: "#c8553d",
      name: n("Postal Clerk", "邮局职员", "郵便局員", "우체국 직원", "Empleado de Correos"),
      voice: { gender: "m", pitch: 1, rate: 1.02 },
      look: {
        look: { skin: "tan", hair: "short", hairColor: "brown" },
        outfit: {
          top: { itemId: "tee", color: "sky" },
          bottom: { itemId: "trousers", color: "denim" },
          hat: { itemId: "cap", color: "blue" },
        },
      },
      persona: {
        roleShort: "postal clerk",
        displayName: n("Max", "马克", "マックス", "맥스", "Max"),
        role: "clerk at the town post office",
        personality: "Precise and friendly, a little fussy about forms and addresses. Loves stamps and likes to show the newest designs.",
        scene: "You stand behind the counter at the Post Office. There's a parcel scale on the counter, a wall of P.O. boxes behind you, a queue rope in front, and a red post box by the door.",
        opening: "[A customer comes up to the counter.]",
        openingKnown: "[{name} comes up to the counter. You recognise them.]",
        reference: {
          title: n("Postage", "邮资", "料金表", "요금표", "Tarifas"),
          items: [
            {
              label: n("Letter stamp (domestic)", "国内信件邮票", "国内の切手（手紙）", "국내 우표 (편지)", "Sello carta nacional"),
              price: n("$0.70", "1.2元", "¥110", "520원", "0,95 €"),
              note: "",
            },
            {
              label: n("Postcard abroad", "寄往国外的明信片", "海外へのはがき", "해외 엽서", "Postal al extranjero"),
              price: n("$1.65", "5元", "¥100", "430원", "1,95 €"),
              note: "arrives in 5–10 days",
            },
            {
              label: n("Letter abroad", "国际信件", "海外への手紙", "해외 편지", "Carta al extranjero"),
              price: n("$1.65", "5.5元", "¥190", "900원", "1,95 €"),
              note: "arrives in 5–10 days",
            },
            {
              label: n("Small parcel (up to 2 kg)", "小包裹（2公斤以内）", "小包（2kgまで）", "소포 (2kg까지)", "Paquete pequeño (hasta 2 kg)"),
              price: n("$10", "20元", "¥1,000", "5,000원", "7 €"),
              note: "2–3 days in the country; no batteries or liquids",
            },
            {
              label: n("Large parcel (up to 10 kg)", "大包裹（10公斤以内）", "大きい荷物（10kgまで）", "큰 소포 (10kg까지)", "Paquete grande (hasta 10 kg)"),
              price: n("$25", "45元", "¥2,500", "12,000원", "18 €"),
              note: "2–3 days in the country",
            },
            {
              label: n("Express (next day)", "特快（次日达）", "速達（翌日）", "빠른우편 (다음 날)", "Urgente (al día siguiente)"),
              price: n("+$15", "+15元", "+¥600", "+5,000원", "+10 €"),
              note: "only within the country",
            },
            {
              label: n("Registered (tracking)", "挂号（可追踪）", "書留（追跡あり）", "등기 (추적 가능)", "Certificado (con seguimiento)"),
              price: n("+$5", "+4元", "+¥480", "+2,500원", "+4 €"),
              note: "needs a signature on delivery",
            },
          ],
        },
        freeChat: "There is no particular task: be a friendly postal clerk (stamps, letters, parcels, small talk about the newest stamp designs).",
      },
    },
  ],
  tasks: [
    {
      id: "post-postcard",
      level: 1,
      goal: n("Buy a stamp to send a postcard to {country}.", "买邮票，把明信片寄到{country}。", "{country}へはがきを送るための切手を買おう。", "{country}에 엽서를 보낼 우표 사기.", "Compra un sello para enviar una postal a {country}."),
      hidden: "The customer wants to send a postcard to {country}. Use the postage list (postcard abroad). The task is complete once they've bought the stamp and know the price (and roughly how long it takes).",
      vars: {
        country: [
          n("Canada", "加拿大", "カナダ", "캐나다", "Canadá"),
          n("Brazil", "巴西", "ブラジル", "브라질", "Brasil"),
          n("France", "法国", "フランス", "프랑스", "Francia"),
          n("Australia", "澳大利亚", "オーストラリア", "호주", "Australia"),
        ],
      },
      complications: ["The new 'cute animals' stamps just arrived; ask if they'd like one of those instead (same price)."],
      opening: "[A customer comes up to the counter holding a postcard.]",
    },
    {
      id: "post-parcel",
      level: 2,
      goal: n("Send a parcel to {who}, and choose {speed}.", "给{who}寄一个包裹，并选择{speed}。", "{who}に小包を送って、{speed}を選ぼう。", "{who}에게 소포 보내기: {speed}.", "Envía un paquete a {who} y elige {speed}."),
      hidden: "The customer is sending a parcel (it weighs about 1.5 kg) to {who}. Weigh it, ask what's inside (no batteries or liquids), make sure the address is written, and help them choose {speed}. The task is complete once the option is chosen and they know the total price.",
      vars: {
        who: [
          n("your grandmother in the countryside", "乡下的奶奶", "田舎のおばあちゃん", "시골에 계신 할머니", "tu abuela del pueblo"),
          n("a friend in another city", "外地的朋友", "別の町の友だち", "다른 도시에 사는 친구", "un amigo de otra ciudad"),
        ],
        speed: [
          n("the cheapest way", "最便宜的方式", "いちばん安い方法", "제일 싼 방법으로", "la forma más barata"),
          n("express, so it arrives tomorrow", "特快，明天就到", "明日届く速達", "내일 도착하는 빠른우편으로", "urgente, para que llegue mañana"),
          n("with tracking", "可以追踪的方式", "追跡できる方法", "추적 가능한 방법으로", "con seguimiento"),
        ],
      },
      complications: [
        "The parcel weighs 2.3 kg: just over the small-parcel limit, so it's a large parcel.",
        "They forgot to write the sender's address on the box.",
      ],
      opening: "[A customer comes up to the counter carrying a box.]",
    },
    {
      id: "post-pickup",
      level: 3,
      goal: n("Pick up a parcel that came while you were out, but {problem}.", "去领取你不在家时送来的包裹，但是{problem}。", "留守中に届いた荷物を受け取ろう。ただし{problem}。", "부재중에 온 소포 찾기. 문제: {problem}.", "Recoge un paquete que llegó cuando no estabas, pero {problem}."),
      hidden: "The customer has come to collect a parcel that arrived while they were out, but {problem}. Follow the rules politely: you normally need the delivery slip and a photo ID with the same name; find a reasonable solution (e.g. other ID, a signature, describing the parcel). The task is complete once the problem is explained and they either get the parcel or know exactly what to bring.",
      vars: {
        problem: [
          n("you lost the delivery slip", "你把取件通知单弄丢了", "不在票をなくしてしまった", "부재중 안내문을 잃어버렸어요", "has perdido el aviso de entrega"),
          n("your name is misspelled on the parcel", "包裹上你的名字写错了", "荷物の名前のつづりが間違っている", "소포에 이름이 잘못 적혀 있어요", "tu nombre está mal escrito en el paquete"),
          n("it's for your neighbour, who asked you to pick it up", "包裹是邻居的，邻居请你帮忙取", "隣の人の荷物で、代わりに取りに来た", "이웃의 소포인데 대신 찾아 달라고 했어요", "es de tu vecino, que te pidió recogerlo"),
        ],
      },
      complications: ["The parcel was sent back to the main depot this morning; offer to have it delivered again tomorrow."],
      opening: "[A customer comes up to the counter.]",
    },
    {
      id: "fw-parcel",
      level: 1,
      quest: "firstweek",
      goal: n("Your family sent you a parcel from home. Pick it up at the post office.", "家里给你寄了一个包裹，去邮局取回来。", "家族から荷物が届いた。郵便局で受け取ろう。", "가족이 집에서 소포를 보냈어요. 우체국에서 찾으세요.", "Tu familia te ha enviado un paquete desde casa. Recógelo en Correos."),
      hidden: "The customer's family sent them a parcel from abroad (snacks from home, a warm blanket, a small rice cooker); it arrived today and is waiting behind your counter. Ask for their name and a photo ID. The name on the label is written in a different order (family name first), so ask them to confirm which is their family name and their given name before you hand it over. Then hand over the parcel (item parcel_box). The task is complete once the parcel is in their hands.",
    },
  ],
  items: [
    {
      id: "post_receipt",
      art: { kind: "doc", accent: "#c8553d" },
      name: n("Postage receipt", "邮寄收据", "郵便の控え", "우편 영수증", "Resguardo de envío"),
    },
    {
      id: "stamp_sheet",
      art: { kind: "stamps" },
      name: n("Sheet of stamps", "一版邮票", "切手シート", "우표 시트", "Hoja de sellos"),
    },
    { id: "parcel_box", art: { kind: "parcel" }, name: n("Parcel", "包裹", "小包", "소포", "Paquete") },
  ],
  expressions: [
    {
      id: "ko-taekbae",
      lang: "ko",
      places: ["post", "apartments"],
      text: "택배",
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("parcel delivery", "快递", "宅配便", "", "paquetería"),
      note: n("Parcels sent by courier; very fast in Korea, often next day.", "快递服务。在韩国很快，常常第二天就到。", "宅配の荷物。韓国では翌日に届くことも多い。", "", "Envío de paquetes por mensajería; en Corea suele llegar al día siguiente."),
    },
    {
      id: "zh-qujianma",
      lang: "zh",
      text: "取件码",
      register: "neutral",
      minLevel: 2,
      reviewed: false,
      meaning: n("parcel pickup code", "", "荷物の受け取りコード", "택배 수령 코드", "código de recogida"),
      note: n("Parcels often wait at a pickup point; you get a code by text to collect them.", "", "荷物は受け取り所に届き、SMSで届くコードで受け取る。", "택배는 보관소에 맡겨지고 문자로 받은 코드로 찾아요.", "Los paquetes esperan en un punto de recogida; recibes un código por SMS."),
    },
  ],
  cultureTips: [],
  signs: [
    {
      kind: "board",
      x: 1094,
      y: 900,
      z: 48,
      text: n("Last collection 5 pm", "最后收件时间：下午5点", "最終集荷 午後5時", "마지막 수거 오후 5시", "Última recogida: 17:00"),
    },
  ],
};
