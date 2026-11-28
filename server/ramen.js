// Hoshimaru Ramen (places/ramen.js): the meal-ticket machine and what the chef may serve.
// - Tickets are bought here (the server checks you're at the machine and have the coins) and kept on
//   the player (player.mealTickets) until the chef serves what's on one: the ticket is used up and
//   becomes the receipt (server/deliveries.js → tryDeliver). The chef never takes money.
// - The いらっしゃいませ moment: if your first words answer the shop's shout of welcome as if it were
//   a greeting, the chef is briefly puzzled and the culture tip shows.
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { positionOf } from "./multiplayer.js";
import { MENU, MACHINE, MAX_TICKETS, TICKET_TTL_MS, RAMEN_PLACE, menuItem, nearMachine } from "../shared/ramen.js";

const BOWLS = MENU.filter(m => m.bowl).map(m => m.item);
const RECENT_MS = 2 * 60 * 60 * 1000;

const live = player => (player?.mealTickets || []).filter(t => Date.now() - t.at < TICKET_TTL_MS && menuItem(t.item));
const view = player => live(player).map(({ uid, item, at, handed }) => ({ uid, item, at, handed: Boolean(handed) }));

/** The machine: your coins and the tickets in your hand (only right next to it). */
export function machine(socketId, playerId) {
  const pos = positionOf(socketId);
  if (!pos || !nearMachine(pos.x, pos.y)) return { error: "far" };
  const player = getPlayer(playerId);
  return { ok: true, coins: player.coins || 0, tickets: view(player), firstTime: !player.mealTicketsBought };
}

/** Press a button: one ticket for one thing. */
export function buy(socketId, playerId, itemId) {
  const pos = positionOf(socketId);
  if (!pos || !nearMachine(pos.x, pos.y)) return { error: "far" };
  const m = menuItem(itemId);
  if (!m) return { error: "invalid" };
  const player = getPlayer(playerId);
  const tickets = live(player);
  if (tickets.length >= MAX_TICKETS) return { error: "full" };
  if ((player.coins || 0) < m.coins) return { error: "coins" };
  const t = { uid: `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, item: m.item, at: Date.now() };
  const first = !player.mealTicketsBought;
  updatePlayer(playerId, { coins: player.coins - m.coins, mealTickets: [...tickets, t], mealTicketsBought: (player.mealTicketsBought || 0) + 1 });
  logEvent(playerId, "ramen_ticket", { item: m.item, coins: m.coins, first });
  const after = getPlayer(playerId);
  return { ok: true, coins: after.coins || 0, tickets: view(after), ticket: { uid: t.uid, item: t.item, at: t.at } };
}

/** The tickets in a player's hand (for the state the browser shows). */
export const ticketsOf = playerId => view(getPlayer(playerId));

/** 食券を渡す: the customer hands every ticket in their hand over the counter. Returns the ones handed now. */
export function handOver(playerId) {
  const player = getPlayer(playerId);
  const tickets = live(player);
  const now = tickets.filter(t => !t.handed);
  if (!now.length) return [];
  updatePlayer(playerId, { mealTickets: tickets.map(t => ({ ...t, handed: true })) });
  logEvent(playerId, "ramen_handover", { items: now.map(t => t.item) });
  return now;
}
/** "2 × 醤油らーめん (Shoyu ramen), 1 × 餃子 (Gyoza (5))" */
export const ticketList = ts => {
  const counts = {};
  for (const t of ts) counts[t.item] = (counts[t.item] || 0) + 1;
  return Object.entries(counts).map(([id, k]) => `${k} × ${menuItem(id).ja} (${menuItem(id).name.en})`).join(", ");
};

/** Served something: use up a ticket for it (one already handed over first). Returns the ticket, or { error }. */
export function takeTicket(playerId, itemId) {
  const player = getPlayer(playerId);
  const tickets = live(player);
  let i = tickets.findIndex(t => t.item === itemId && t.handed);
  if (i < 0) i = tickets.findIndex(t => t.item === itemId);
  if (i < 0) return { error: "ticket" };
  // kaedama: only for someone who has a bowl of ramen (served in the last couple of hours)
  if (menuItem(itemId)?.kaedama && !(player.items || []).some(x => BOWLS.includes(x.id) && Date.now() - x.at < RECENT_MS)) return { error: "bowl" };
  const [t] = tickets.splice(i, 1);
  updatePlayer(playerId, { mealTickets: tickets });
  logEvent(playerId, menuItem(itemId)?.kaedama ? "ramen_kaedama" : "ramen_served", { item: itemId });
  return t;
}

/** The ticket is the receipt: "食券 · とんこつらーめん (Tonkotsu ramen) · 🪙6", then what the chef wrote on it. */
export function ticketReceipt(t, target, note = "") {
  const m = menuItem(t.item);
  const name = target === "ja" ? m.ja : `${m.ja} (${m.name[target] || m.name.en})`;
  return `🎫 ${MACHINE.ticket.ja} · ${name} · 🪙${m.coins}${note ? `\n${note}` : ""}`;
}

/** The chef's part of the system prompt: the tickets in the customer's hand, and what they've already had. */
export function ramenBlock(session, player) {
  const tickets = live(player);
  const counts = {};
  for (const t of tickets) counts[t.item] = (counts[t.item] || 0) + 1;
  const had = (player.items || []).filter(x => BOWLS.includes(x.id) && Date.now() - x.at < RECENT_MS).map(x => menuItem(x.id).ja);
  const L = [];
  // (the shop is full of Japanese, so without this the chef drifts into Japanese with learners of other languages)
  if (player.target !== "ja") L.push(`# Your language here (most important)\nApart from the shout いらっしゃいませ and a few Japanese ramen words (かため, 替玉, 食券…), you speak ${langName(player.target)} with this customer, from your very first line to the last.`);
  L.push("# Meal tickets (most important)");
  const lines = ts => Object.entries(ts.reduce((o, t) => ({ ...o, [t.item]: (o[t.item] || 0) + 1 }), {})).map(([id, k]) => `- ${k} × ${menuItem(id).ja} (${menuItem(id).name.en}): item "${id}"`).join("\n");
  const onCounter = tickets.filter(t => t.handed), inHand = tickets.filter(t => !t.handed);
  if (onCounter.length) L.push(`The customer has handed you these tickets (they're on the counter): confirm the order from them (read them out), ask what you need to (for a ramen: how they like it), then serve:\n${lines(onCounter)}`);
  if (inHand.length) L.push(`The customer is still holding these tickets (bought at the machine, not handed over yet). When they order, ask for the ticket (食券お願いします); if they say they're giving it to you, take it:\n${lines(inHand)}`);
  if (!tickets.length) L.push("The customer has NO meal tickets. You can answer questions about the menu, but you can't serve anything: point them to the ticket machine (食券機) outside the shop, just left of the door.");
  if (had.length) L.push(`They already have their ramen today (${had.join(", ")}): don't serve that again unless they hand you another ticket for it.`);
  L.push(`Only hand over things they have a ticket for, one item per ticket. Never take money or talk about paying: they paid at the machine.
For a ramen bowl, ask their preferences first (firmness, soup, oil) and hand it over only after they've answered. For kaedama, ask only how firm (the noodles go into the soup they already have). In "receipt", write only what you put on their ticket, in ${langName(player.target)}, short: e.g. "麺かため・味ふつう・油少なめ" (in Japanese for learners of Japanese, otherwise translated, keeping the Japanese words in brackets), and anything left off (e.g. "チャーシュー抜き").`);
  return L.join("\n");
}
const langName = t => ({ en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", es: "Spanish" })[t] || "English";

// Answering いらっしゃいませ (a hello, or いらっしゃいませ back) as your very first words
const GREETING = /^\s*(いらっしゃいませ|こんにちは|こんばんは|おはよう|どうも|hello|hi|hey|good (morning|afternoon|evening)|你好|您好|嗨|안녕|hola|buenas|buenos)/i;
/**
 * The customer's first words at the ramen counter. Returns a hidden note for the chef and the culture
 * tip to show, or null. (Only once per conversation, and only for a short greeting-like reply.)
 */
export function greetingMoment(session, playerLine) {
  if (session.greetingChecked || playerLine.startsWith("[")) return null;
  session.greetingChecked = true;
  const said = playerLine.trim();
  if (!GREETING.test(said) || said.length > 40) return null;
  logEvent(session.playerId, "ramen_irasshaimase_reply", { text: said.slice(0, 40) });
  return {
    note: "\n[Hidden note: the customer just answered your いらっしゃいませ as if it were a greeting that needs a reply. In Japan nobody answers it: it's the shop's shout of welcome. Show a brief, friendly puzzled beat (a blink, a little laugh, \"…? ah, はい！\"), then carry on normally. Don't explain the custom.]",
    tip: { place: RAMEN_PLACE, id: "lt-irasshaimase" },
  };
}
