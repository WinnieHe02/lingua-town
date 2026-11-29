// Main Street Bank & Mobile
//
// Place checklist
// 1. Communication unique to this place: Opening a first account and getting a phone number: documents, fees, contracts vs prepaid, checking you understood.
// 2. Real-life need or interest hook: Real-life need (First Week).
// 3. Multiplayer hook: Players compare plans; co-op tasks.
// 4. IP-safe: Yes: fictional bank and carrier.
//
// Format: see places/README.md.
import { n } from "./_kit.js";

export default {
  id: "bank",
  district: "main",
  // where this place really is: fixed, whatever language the player is learning (shared/places.js → settingOf)
  setting: { where: "a bank branch with a phone-shop counter in Los Angeles, USA", culture: "American banking and phone customs: open an account with a passport and student ID, debit cards, prepaid or monthly phone plans, a US phone number", menuLang: "en" },
  name: n("Bank & Phone Store", "银行和手机店", "銀行＆携帯ショップ", "은행 & 휴대폰 매장", "Banco y tienda de móviles"),
  groups: [],
  building: {
    x: 700,
    y: 1120,
    w: 380,
    h: 280,
    door: 90,
    doorSide: "east",
    doorAt: 200,
    floor: "#e9eef4",
    wall: "#2f5d8a",
    accent: "#7fb0d9",
    sign: "🏦",
  },
  interior: { art: "bank", floor: "tiles" },
  dialogue: { art: "bank" },
  audio: { music: "town", ambience: "indoor" },
  research: { tags: ["survival", "admin"] },
  characters: [
    {
      id: "banker",
      order: 7,
      x: 890,
      y: 1205,
      color: "#2f5d8a",
      name: n("Bank & Phone Clerk", "银行和手机店店员", "窓口スタッフ", "창구 직원", "Empleada del banco"),
      voice: { gender: "f", pitch: 1, rate: 0.95 },
      look: {
        look: { skin: "brown", hair: "long", hairColor: "black" },
        outfit: {
          top: { itemId: "tee", color: "white" },
          bottom: { itemId: "trousers", color: "black" },
          neck: { itemId: "scarf", color: "blue" },
          shoes: { itemId: "sneakers", color: "black" },
        },
      },
      persona: {
        roleShort: "bank and phone store clerk",
        displayName: n("Priya", "普丽娅", "プリヤ", "프리야", "Priya"),
        role: "clerk at the Bank & Phone Store, a small bank branch with a phone shop counter, where many new international students open their first account and get their first local phone number",
        personality: "Patient, organised and reassuring. Has helped hundreds of newcomers, explains paperwork step by step, and gently checks that people understood the important parts (fees, what to bring).",
        scene: "You sit behind the counter at Main Street Bank & Mobile. Behind you there's a display of phones and SIM cards; on the counter there's a card printer, a pen on a chain and a little bowl of sweets.",
        opening: "[A customer comes up to the counter.]",
        openingKnown: "[{name} comes up to the counter. You recognise them.]",
        reference: {
          title: n("Plans & accounts", "套餐和账户", "プランと口座", "요금제와 계좌", "Planes y cuentas"),
          items: [
            {
              label: n("SIM card", "SIM卡", "SIMカード", "유심 카드", "Tarjeta SIM"),
              price: n("$10", "10元", "¥1,000", "7,700원", "5 €"),
              note: "eSIM also possible; phone must be unlocked",
            },
            {
              label: n("Prepaid plan, 10 GB", "预付费套餐 10GB", "プリペイド 10GB", "선불 요금제 10GB", "Prepago 10 GB"),
              price: n("$25 / month", "39元/月", "¥2,500/月", "33,000원/월", "15 €/mes"),
              note: "no contract, no credit check; unlimited calls and texts",
            },
            {
              label: n("Prepaid plan, unlimited data", "预付费套餐 无限流量", "プリペイド 無制限", "선불 무제한", "Prepago datos ilimitados"),
              price: n("$40 / month", "79元/月", "¥3,500/月", "55,000원/월", "25 €/mes"),
              note: "no contract, no credit check",
            },
            {
              label: n("Monthly contract", "合约套餐", "月額契約", "약정 요금제", "Contrato mensual"),
              price: n("$35 / month", "59元/月", "¥3,000/月", "45,000원/월", "20 €/mes"),
              note: "needs a local credit history; 2-year contract",
            },
            {
              label: n("Student checking account", "学生支票账户", "学生用口座", "학생 입출금 계좌", "Cuenta de estudiante"),
              price: n("free", "免费", "無料", "무료", "gratis"),
              note: "bring a passport, student ID or admission letter, and an address; debit card printed on the spot",
            },
            {
              label: n("International transfer", "国际汇款", "海外送金", "해외 송금", "Transferencia internacional"),
              price: n("$15", "15元", "¥1,500", "20,000원", "10 €"),
              note: "arrives in 1–3 working days",
            },
          ],
        },
        freeChat: "There is no particular task: be a friendly bank and phone store clerk (answer questions about phone plans, bank accounts, sending money home, and small talk about settling in).",
      },
    },
  ],
  tasks: [
    {
      id: "fw-phone",
      level: 1,
      quest: "firstweek",
      goal: n("You just arrived: get a SIM card and choose a phone plan at the Bank & Phone Store.", "你刚到这里：在银行和手机店办一张SIM卡，选一个手机套餐。", "到着したばかり：銀行＆携帯ショップでSIMカードを作って、料金プランを選ぼう。", "막 도착했어요: 은행 & 휴대폰 매장에서 유심을 사고 요금제를 고르세요.", "Acabas de llegar: consigue una tarjeta SIM y elige un plan en el Banco y tienda de móviles."),
      hidden: "The customer is a student who has just arrived in town from abroad and needs a local phone number. Help them like a real phone-shop clerk: ask whether their phone is unlocked (if they don't know, offer to check it), how much data they need, and whether they want prepaid or a monthly contract. Monthly contracts need a local credit history, which a newcomer usually doesn't have, so recommend a prepaid plan. Ask to see a photo ID (a passport is fine). The task is complete once they've chosen a plan and shown ID, and you've put in the SIM, activated it and told them their new phone number is ready.",
    },
    {
      id: "fw-bank",
      level: 1,
      quest: "firstweek",
      goal: n("Open a student bank account and get a debit card.", "开一个学生银行账户，拿到借记卡。", "学生用の銀行口座を開いて、デビットカードをもらおう。", "학생 계좌를 만들고 체크카드를 받으세요.", "Abre una cuenta de estudiante y consigue una tarjeta de débito."),
      hidden: "The customer is a new international student who wants to open a bank account. Ask for what a real bank asks for: a passport, a student ID or the university's admission letter, and a local address (if they don't have a flat yet, the university's address is fine for now). Explain the free student checking account (no monthly fee, a debit card, online banking). The task is complete once they've given you what you asked for and agreed to open the account; then tell them their debit card is printed and ready today, and that their first student allowance has just arrived in the account.",
    },
  ],
  items: [
    {
      id: "sim_card",
      art: { kind: "sim" },
      name: n("SIM card with your new number", "新号码的SIM卡", "新しい番号のSIMカード", "새 번호 유심 카드", "Tarjeta SIM con tu nuevo número"),
    },
    {
      id: "bank_card",
      art: { kind: "card" },
      name: n("Debit card", "借记卡", "デビットカード", "체크카드", "Tarjeta de débito"),
    },
  ],
  expressions: [],
  cultureTips: [],
  signs: [
    {
      kind: "board",
      x: 1094,
      y: 1340,
      z: 30,
      text: n("Student accounts: no fees", "学生账户：免手续费", "学生口座：手数料無料", "학생 계좌: 수수료 없음", "Cuentas de estudiante: sin comisiones"),
    },
  ],
};
