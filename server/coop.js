// Co-op tasks: two players get different halves of the information and must talk to solve it.
// Two rounds: round 1 is in player A's target language (A asks, B helps), then they swap,
// so each player practises their own target language once with the other as the "native" helper.
// Language rule: messages must be in the round's language (checked here), and the answer only
// counts once both players have said something in that language during the round.
// Answers are multiple choice and checked by the server: no AI judging of player-to-player chat.
import { getPlayer, updatePlayer } from "./store.js";
import { coinsFor } from "./tasks.js";
import { SHOP_ITEMS, itemLabel } from "../shared/items.js";
import { inLanguage } from "../shared/lang.js";
import { rememberPartner, recordHeard, recordExchange } from "./social.js";
import { contribute } from "./town.js";
import { logEvent } from "./analytics.js";
import { coopDone } from "./missions.js";

const INVITE_MS = 30_000;
const REPEAT_WINDOW_MS = 60 * 60 * 1000;
const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const sample = (arr, n) => shuffle(arr).slice(0, n);

// ---------------------------------------------------------------- scenarios
// Each round() returns text in the round's language L (cards, question, options), plus the
// instructions in each player's NATIVE language so they always understand what to do.

const MONEY = new Proxy({}, { get: () => x => "$" + (Number.isInteger(x) ? x : x.toFixed(2)) }); // US dollars for everyone (the town is in Los Angeles)
// Wrong answers for the picnic total are this far apart (US dollars: the town is in Los Angeles).
const MONEY_STEP = { en: 2, zh: 10, ja: 100, ko: 1000, es: 2 };
// A text in every language: n(en, zh, ja, ko, es).
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
const COINS = n("coins", "金币", "コイン", "코인", "monedas");

const SCENARIOS = {
  picnic: {
    title: n("Picnic shopping", "野餐购物", "ピクニックの買い物", "피크닉 장보기", "Compras para un pícnic"),
    round(L) {
      const menu = [
        { name: n("lemonade", "柠檬水", "レモネード", "레모네이드", "limonada"), price: n(4, 20, 300, 3000, 3) },
        { name: n("iced tea", "冰茶", "アイスティー", "아이스티", "té helado"), price: n(3, 15, 250, 2500, 2) },
        { name: n("dumplings", "饺子", "餃子", "만두", "empanadillas"), price: n(12, 68, 800, 10000, 10) },
        { name: n("fried rice", "炒饭", "チャーハン", "볶음밥", "arroz frito"), price: n(11, 58, 900, 9000, 9) },
        { name: n("muffin", "松饼", "マフィン", "머핀", "magdalena"), price: n(3, 16, 250, 3500, 2) },
        { name: n("fruit cup", "水果杯", "フルーツカップ", "과일컵", "vaso de fruta"), price: n(5, 26, 400, 4000, 4) },
      ];
      const list = sample(menu, 3).map(m => ({ ...m, qty: 1 + Math.floor(Math.random() * 3) }));
      const total = list.reduce((sum, m) => sum + m.qty * m.price.en, 0);
      const step = MONEY_STEP.en; // (US dollars for everyone)
      const options = shuffle([...new Set([total, total + step, total - step, total + 2 * step, total + 3 * step].filter(x => x > 0))].slice(0, 4));
      return {
        askerCard: { title: n("Shopping list", "购物清单", "買い物リスト", "장보기 목록", "Lista de la compra")[L], lines: list.map(m => `${m.qty} × ${m.name[L]}`) },
        helperCard: { title: n("Price board", "价目表", "値段表", "가격표", "Lista de precios")[L], lines: menu.map(m => `${m.name[L]} — ${MONEY[L](m.price.en)}`) },
        question: n("How much is everything on your list in total?", "清单上的东西一共多少钱？", "リストのものは全部でいくら？", "목록에 있는 것 전부 얼마예요?", "¿Cuánto cuesta todo lo de tu lista en total?")[L],
        options: options.map(MONEY[L]),
        answer: options.indexOf(total),
        askerTask: n(
          "You have the shopping list; your partner has the prices. Ask about each price, then choose the total.",
          "你有购物清单，对方有价目表。问清楚每样东西的价格，然后选出总价。",
          "あなたは買い物リストを、相手は値段表を持っています。それぞれの値段を聞いて、合計を選びましょう。",
          "당신은 장보기 목록을, 상대는 가격표를 가지고 있어요. 하나씩 가격을 물어보고 합계를 고르세요.",
          "Tú tienes la lista de la compra; tu compañero tiene los precios. Pregunta cada precio y elige el total.",
        ),
        helperTask: n(
          "You have the price board. Your partner will ask about prices. Answer them; don't just paste the whole board!",
          "你有价目表。对方会问你价格，请回答他，不要直接把整张表发过去哦！",
          "あなたは値段表を持っています。相手が値段を聞いてくるので答えてあげましょう。表を丸ごと送らないでね！",
          "당신은 가격표를 가지고 있어요. 상대가 가격을 물어보면 대답해 주세요. 표를 통째로 보내지는 마세요!",
          "Tú tienes la lista de precios. Tu compañero te preguntará; contéstale, ¡no pegues la lista entera!",
        ),
      };
    },
  },

  gift: {
    title: n("A gift for a friend", "给朋友挑礼物", "友だちへのプレゼント", "친구 선물 고르기", "Un regalo para un amigo"),
    round(L) {
      // Build a shop stock where exactly one item + colour fits the friend's wishes.
      for (let attempt = 0; attempt < 50; attempt++) {
        const stock = sample(SHOP_ITEMS, 4).map(item => ({
          item,
          colors: sample(Object.keys(item.colors), Math.min(2, Object.keys(item.colors).length)),
          price: item.price + pick([-5, 0, 5, 10]),
        }));
        const allColors = [...new Set(stock.flatMap(st => st.colors))];
        const color = pick(allColors);
        const noSlot = pick(["hat", "face", "neck", "top", "shoes", null]);
        const budget = pick([40, 45, 50, 55, 60]);
        const fits = st => st.colors.includes(color) && st.price <= budget && st.item.slot !== noSlot;
        const matches = stock.filter(fits);
        if (matches.length !== 1) continue;
        const correct = matches[0];
        const combos = stock.flatMap(st => st.colors.map(c => ({ s: st, c })));
        const wrong = sample(combos.filter(x => !(x.s === correct && x.c === color)), 3);
        const options = shuffle([{ s: correct, c: color }, ...wrong]);
        const colorName = correct.item.colors[color][L];
        const never = {
          hat: n("They never wear hats.", "朋友从来不戴帽子。", "友だちは帽子をかぶりません。", "친구는 모자를 절대 안 써요.", "Nunca lleva sombreros ni gorras."),
          face: n("They never wear sunglasses.", "朋友从来不戴墨镜。", "友だちはサングラスをかけません。", "친구는 선글라스를 절대 안 껴요.", "Nunca lleva gafas de sol."),
          neck: n("They never wear scarves.", "朋友从来不戴围巾。", "友だちはマフラーをしません。", "친구는 목도리를 절대 안 해요.", "Nunca lleva bufanda."),
          top: n("They never wear T-shirts or hoodies.", "朋友从来不穿T恤或连帽衫。", "友だちはTシャツもパーカーも着ません。", "친구는 티셔츠나 후드티를 절대 안 입어요.", "Nunca lleva camisetas ni sudaderas."),
          shoes: n("They never wear boots.", "朋友从来不穿靴子。", "友だちはブーツをはきません。", "친구는 부츠를 절대 안 신어요.", "Nunca lleva botas."),
        };
        const wishes = [
          n(`Their favourite colour is ${colorName}.`, `朋友最喜欢${colorName}。`, `友だちの好きな色は${colorName}です。`, `친구가 제일 좋아하는 색: ${colorName}`, `Su color favorito: ${colorName}.`)[L],
          n(`Your budget is ${budget} coins.`, `你的预算是${budget}个金币。`, `予算は${budget}コインです。`, `예산은 ${budget}코인이에요.`, `Tu presupuesto es de ${budget} monedas.`)[L],
        ];
        if (noSlot) wishes.push(never[noSlot][L]);
        const list = { en: ", ", zh: "、", ja: "・", ko: ", ", es: ", " }[L];
        return {
          askerCard: { title: n("About your friend", "关于你的朋友", "友だちについて", "친구에 대해", "Sobre tu amigo")[L], lines: wishes },
          helperCard: {
            title: n("Shop stock today", "今天店里有的货", "今日の在庫", "오늘 가게에 있는 물건", "Lo que hay hoy en la tienda")[L],
            lines: stock.map(st => `${st.item.name[L]} — ${st.colors.map(c => st.item.colors[c][L]).join(list)} — ${st.price} ${COINS[L]}`),
          },
          question: n("Which gift fits your friend best?", "哪个礼物最适合你的朋友？", "どのプレゼントがいちばん合う？", "어떤 선물이 친구에게 제일 잘 맞을까요?", "¿Qué regalo le va mejor a tu amigo?")[L],
          options: options.map(x => itemLabel(x.s.item, x.c, L)),
          answer: options.findIndex(x => x.s === correct && x.c === color),
          askerTask: n(
            "You know what your friend likes; your partner knows what the shop has. Describe your friend and choose the gift.",
            "你知道朋友喜欢什么，对方知道店里有什么。描述你的朋友，然后选出礼物。",
            "あなたは友だちの好みを、相手はお店の在庫を知っています。友だちのことを説明して、プレゼントを選びましょう。",
            "당신은 친구가 뭘 좋아하는지, 상대는 가게에 뭐가 있는지 알아요. 친구를 설명하고 선물을 고르세요.",
            "Tú sabes qué le gusta a tu amigo; tu compañero sabe qué hay en la tienda. Describe a tu amigo y elige el regalo.",
          ),
          helperTask: n(
            "You can see the shop's stock. Ask what their friend likes and help them find something that fits.",
            "你能看到店里的货。问问对方的朋友喜欢什么，帮他找到合适的礼物。",
            "あなたはお店の在庫が見えます。友だちの好みを聞いて、合うものを一緒に探してあげましょう。",
            "당신은 가게 물건을 볼 수 있어요. 친구가 뭘 좋아하는지 물어보고 맞는 걸 찾아 주세요.",
            "Tú ves lo que hay en la tienda. Pregunta qué le gusta a su amigo y ayúdale a encontrar algo adecuado.",
          ),
        };
      }
      return SCENARIOS.picnic.round(L); // extremely unlikely fallback
    },
  },

  bus: {
    title: n("Catch the right bus", "坐对公交车", "正しいバスに乗ろう", "맞는 버스 타기", "Coge el autobús correcto"),
    round(L) {
      const places = [
        n("the museum", "博物馆", "博物館", "박물관", "el museo"),
        n("the train station", "火车站", "駅", "기차역", "la estación de tren"),
        n("the airport", "机场", "空港", "공항", "el aeropuerto"),
        n("the zoo", "动物园", "動物園", "동물원", "el zoo"),
        n("the hospital", "医院", "病院", "병원", "el hospital"),
        n("the university", "大学", "大学", "대학교", "la universidad"),
      ];
      const stops = sample(places, 4);
      const numbers = sample([3, 5, 7, 9, 12, 15, 21, 33], 4);
      const times = sample(["9:05", "9:20", "9:35", "9:50", "10:10", "10:25"], 4);
      const buses = stops.map((p, i) => ({ place: p, no: numbers[i], time: times[i] }));
      const goal = pick(buses);
      const label = b => n(`Bus ${b.no}, leaving at ${b.time}`, `${b.no}路，${b.time}出发`, `${b.no}番バス、${b.time}発`, `${b.no}번 버스, ${b.time} 출발`, `Autobús ${b.no}, sale a las ${b.time}`)[L];
      const other = pick(buses.filter(b => b !== goal));
      const options = shuffle([
        goal,
        { no: goal.no, time: other.time },
        { no: other.no, time: goal.time },
        pick(buses.filter(b => b !== goal && b !== other)),
      ]);
      const to = goal.place[L];
      return {
        askerCard: {
          title: n("Where you need to go", "你要去的地方", "行き先", "가야 하는 곳", "Adónde tienes que ir")[L],
          lines: [n(`You need to get to ${to}.`, `你要去${to}。`, `${to}に行かなければなりません。`, `가야 하는 곳: ${to}`, `Tienes que ir hasta ${to}.`)[L]],
        },
        helperCard: {
          title: n("Bus timetable", "公交时刻表", "バスの時刻表", "버스 시간표", "Horario de autobuses")[L],
          lines: buses.map(b => n(`Bus ${b.no} → ${b.place.en}, next bus ${b.time}`, `${b.no}路 → ${b.place.zh}，下一班 ${b.time}`,
            `${b.no}番 → ${b.place.ja}、次は ${b.time}`, `${b.no}번 → ${b.place.ko}, 다음 버스 ${b.time}`, `Autobús ${b.no} → ${b.place.es}, próximo a las ${b.time}`)[L]),
        },
        question: n("Which bus do you take, and when does it leave?", "你要坐哪路车？几点出发？", "何番のバスに乗る？何時に出る？", "몇 번 버스를 타요? 몇 시에 출발해요?", "¿Qué autobús coges y a qué hora sale?")[L],
        options: options.map(label),
        answer: options.indexOf(goal),
        askerTask: n(
          "You know where you're going; your partner has the timetable. Ask which bus to take and when it leaves.",
          "你知道要去哪儿，对方有时刻表。问清楚坐哪路车、几点出发。",
          "あなたは行き先を、相手は時刻表を知っています。何番のバスに何時に乗ればいいか聞きましょう。",
          "당신은 갈 곳을, 상대는 시간표를 알고 있어요. 몇 번 버스를 몇 시에 타야 하는지 물어보세요.",
          "Tú sabes adónde vas; tu compañero tiene el horario. Pregunta qué autobús coger y a qué hora sale.",
        ),
        helperTask: n(
          "You have the bus timetable. Ask where they're going and tell them which bus and when.",
          "你有公交时刻表。问对方要去哪儿，告诉他坐哪路车、几点出发。",
          "あなたはバスの時刻表を持っています。行き先を聞いて、何番のバスが何時に出るか教えてあげましょう。",
          "당신은 버스 시간표를 가지고 있어요. 어디 가는지 물어보고, 몇 번 버스가 몇 시에 있는지 알려 주세요.",
          "Tú tienes el horario de autobuses. Pregunta adónde va y dile qué autobús coger y a qué hora.",
        ),
      };
    },
  },
};

// ---------------------------------------------------------------- state
const invites = new Map();   // inviteId -> { from: member, to: member, scenario, expires }
const coops = new Map();     // coopId -> session
const coopOf = new Map();    // socketId -> coopId
let io = null;

export function initCoop(server) { io = server; }

const emit = (member, event, data) => io.sockets.sockets.get(member.socketId)?.emit(event, data);
const newId = () => Math.random().toString(36).slice(2, 10);

export function inCoop(socketId) { return coopOf.has(socketId); }

/** member = { socketId, playerId, publicId } from the multiplayer presence. */
export function invite(from, to) {
  if (inCoop(from.socketId) || inCoop(to.socketId)) return { error: "busy" };
  for (const inv of invites.values()) {
    if (inv.from.socketId === from.socketId && inv.expires > Date.now()) return { error: "pending" };
  }
  const scenario = pick(Object.keys(SCENARIOS));
  const id = newId();
  invites.set(id, { id, from, to, scenario, expires: Date.now() + INVITE_MS });
  setTimeout(() => {
    if (invites.delete(id)) emit(from, "coop:declined", { reason: "timeout" });
  }, INVITE_MS);
  const fromPlayer = getPlayer(from.playerId);
  emit(to, "coop:invited", { inviteId: id, from: { id: from.publicId, name: fromPlayer?.name }, title: SCENARIOS[scenario].title });
  return { ok: true };
}

export function respond(socketId, inviteId, accept) {
  const inv = invites.get(inviteId);
  if (!inv || inv.to.socketId !== socketId) return { error: "expired" };
  invites.delete(inviteId);
  if (!accept) {
    emit(inv.from, "coop:declined", { reason: "declined", name: getPlayer(inv.to.playerId)?.name });
    return { ok: true };
  }
  if (inCoop(inv.from.socketId) || inCoop(inv.to.socketId)) return { error: "busy" };
  start(inv.from, inv.to, inv.scenario);
  return { ok: true };
}

function start(a, b, scenario) {
  const pa = getPlayer(a.playerId), pb = getPlayer(b.playerId);
  const members = [
    { ...a, name: pa.name, native: pa.native, target: pa.target, level: pa.level },
    { ...b, name: pb.name, native: pb.native, target: pb.target, level: pb.level },
  ];
  // Round 1: A asks in A's target language. Round 2: they swap.
  const rounds = [0, 1].map(asker => {
    const lang = members[asker].target;
    return { asker, lang, ...SCENARIOS[scenario].round(lang) };
  });
  const session = { id: newId(), scenario, members, rounds, round: 0, wrongAnswers: 0, messages: [], spoke: [0, 0] };
  rememberPartner(a.playerId, b.playerId);
  rememberPartner(b.playerId, a.playerId);
  coops.set(session.id, session);
  for (const m of members) coopOf.set(m.socketId, session.id);
  pushState(session);
}

/** Each player sees only their own half of the information (and the answer options only if they're asking). */
function viewFor(session, index) {
  const me = session.members[index];
  const partner = session.members[1 - index];
  const r = session.rounds[session.round];
  const asking = r.asker === index;
  return {
    id: session.id,
    title: SCENARIOS[session.scenario].title[me.native],
    round: session.round + 1,
    rounds: session.rounds.length,
    lang: r.lang,
    partner: { id: partner.publicId, name: partner.name },
    role: asking ? "asker" : "helper",
    task: (asking ? r.askerTask : r.helperTask)[me.native],
    card: asking ? r.askerCard : r.helperCard,
    question: asking ? r.question : null,
    options: asking ? r.options : null,
  };
}

function pushState(session) {
  session.members.forEach((m, i) => emit(m, "coop:state", viewFor(session, i)));
}

export function say(socketId, text) {
  const session = coops.get(coopOf.get(socketId));
  if (!session) return { error: "no coop" };
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (!clean) return { error: "empty" };
  const index = session.members.findIndex(m => m.socketId === socketId);
  const from = session.members[index];
  const lang = session.rounds[session.round].lang;
  // This round is played in one language: a message clearly in another one isn't sent.
  const ok = inLanguage(clean, lang);
  if (ok === false) return { error: "language", lang };
  if (ok) session.spoke[index]++;
  const msg = { from: from.publicId, name: from.name, text: clean };
  session.members.forEach(m => emit(m, "coop:message", msg));
  const line = { fromId: from.playerId, name: from.name, text: clean, at: Date.now(), channel: "coop" };
  for (const m of session.members) recordHeard(m.playerId, line);
  recordExchange(from.playerId, session.members[1 - index].playerId);
  return { ok: true };
}

export function answer(socketId, choice) {
  const session = coops.get(coopOf.get(socketId));
  if (!session) return { error: "no coop" };
  const index = session.members.findIndex(m => m.socketId === socketId);
  const r = session.rounds[session.round];
  if (r.asker !== index) return { error: "not your turn" };
  if (session.spoke.some(n => n === 0)) return { error: "talk first", lang: r.lang };
  if (Number(choice) !== r.answer) {
    session.wrongAnswers++;
    session.members.forEach(m => emit(m, "coop:feedback", { correct: false, by: session.members[index].name }));
    return { ok: true, correct: false };
  }
  session.members.forEach(m => emit(m, "coop:feedback", { correct: true, by: session.members[index].name, round: session.round + 1 }));
  if (session.round + 1 < session.rounds.length) {
    session.round++;
    session.spoke = [0, 0];
    pushState(session);
  } else {
    finish(session);
  }
  return { ok: true, correct: true };
}

// Co-op pays the most: top-level base × score bonus × 2, less if you repeat the same scenario within an hour.
function finish(session) {
  const key = `coop:${session.scenario}`;
  const avgScore = session.wrongAnswers === 0 ? 3 : session.wrongAnswers <= 2 ? 2 : 1;
  for (const m of session.members) {
    const player = getPlayer(m.playerId);
    if (!player) continue;
    const now = Date.now();
    const repeat = (player.history || []).filter(h => h.templateId === key && now - h.at < REPEAT_WINDOW_MS).length;
    const coins = coinsFor({ level: 3, avgScore, repeat, coop: true });
    updatePlayer(m.playerId, {
      coins: (player.coins || 0) + coins,
      history: [...(player.history || []), { templateId: key, at: now, score: avgScore, coins }].slice(-200),
    });
    emit(m, "coop:done", { coins, perfect: session.wrongAnswers === 0, repeat });
    logEvent(m.playerId, "coop_complete", { scenario: session.scenario, wrong: session.wrongAnswers });
    coopDone(m.playerId); // the notice board's language exchange
  }
  contribute(1);
  end(session, null);
}

function end(session, reason) {
  coops.delete(session.id);
  for (const m of session.members) {
    coopOf.delete(m.socketId);
    if (reason) emit(m, "coop:ended", { reason });
  }
}

/** A player left the co-op (button or disconnect): it ends for both. */
export function leave(socketId, reason = "left") {
  for (const [id, inv] of invites) if (inv.from.socketId === socketId || inv.to.socketId === socketId) invites.delete(id);
  const session = coops.get(coopOf.get(socketId));
  if (!session) return { ok: true };
  const who = session.members.find(m => m.socketId === socketId);
  end(session, { reason, name: who?.name });
  return { ok: true };
}

export function partnerOf(socketId) {
  const session = coops.get(coopOf.get(socketId));
  return session?.members.find(m => m.socketId !== socketId) || null;
}

export function memberForCoop(socketId) {
  const session = coops.get(coopOf.get(socketId));
  return session ? session.members.find(m => m.socketId === socketId) : null;
}

/** Testing helper: generate every scenario's rounds to check they're valid. */
export function _sampleRounds(lang) {
  return Object.fromEntries(Object.entries(SCENARIOS).map(([k, s]) => [k, s.round(lang)]));
}
