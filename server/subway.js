// The subway (shared/subway.js): buying a ticket or tapping a transit card at a station entrance,
// then boarding. Everything is checked here: that you're at the entrance, that you picked a stop
// this line goes to, coins, the ticket. Boarding moves you to the other station straight away
// (the browser shows the ride meanwhile), and research records how you got there ("subway").
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { positionOf, moveTo } from "./multiplayer.js";
import { STATIONS, OTHER_STOPS, TICKET_COINS, CARD_COINS, TICKET_TTL_MS, stationAt, otherEnd } from "../shared/subway.js";

const tickets = new Map(); // socketId -> { from, to, how, at }

function here(socketId) {
  const pos = positionOf(socketId);
  return pos ? stationAt(pos.x, pos.y) : null;
}

/** What the machine needs: where you are, where the line goes, your coins and whether you have a card. */
export function machine(socketId, playerId) {
  const st = here(socketId);
  if (!st) return { error: "far" };
  const player = getPlayer(playerId);
  return { station: st.id, card: Boolean(player.transitCard), coins: player.coins || 0, ticket: tickets.get(socketId)?.from === st.id };
}

/** Buy a transit card (once). */
export function buyCard(socketId, playerId) {
  const st = here(socketId);
  if (!st) return { error: "far" };
  const player = getPlayer(playerId);
  if (player.transitCard) return { card: true, coins: player.coins || 0 };
  if ((player.coins || 0) < CARD_COINS) return { error: "coins" };
  updatePlayer(playerId, { coins: player.coins - CARD_COINS, transitCard: { at: Date.now() } });
  logEvent(playerId, "subway_card", { station: st.id });
  return { card: true, coins: player.coins - CARD_COINS };
}

/**
 * Pay for a ride: `how` "ticket" (choose a stop and pay) or "card" (tap). `dest` is the stop picked
 * on the machine; `wrong` how many wrong stops were tried first (the reading task, for research).
 */
export function pay(socketId, playerId, { how, dest, wrong = 0, seconds = null } = {}) {
  const st = here(socketId);
  if (!st) return { error: "far" };
  const to = otherEnd(st.id);
  const player = getPlayer(playerId);
  if (how === "card") {
    if (!player.transitCard) return { error: "no card" };
  } else {
    if (dest !== to.id) return { error: OTHER_STOPS.some(s => s.id === dest) || STATIONS[dest] ? "other line" : "invalid" };
    if ((player.coins || 0) < TICKET_COINS) return { error: "coins" };
    updatePlayer(playerId, { coins: player.coins - TICKET_COINS });
  }
  tickets.set(socketId, { from: st.id, to: to.id, how: how === "card" ? "card" : "ticket", at: Date.now() });
  logEvent(playerId, "subway_ticket", { from: st.id, to: to.id, how: how === "card" ? "card" : "ticket",
    wrong: Math.max(0, Math.min(20, Number(wrong) || 0)), seconds: Number.isFinite(seconds) ? Math.round(seconds) : null });
  return { ok: true, to: to.id, coins: getPlayer(playerId).coins || 0 };
}

/** Get on the train: you're moved to the other station (the browser plays the ride over the move). */
export function board(socketId, playerId) {
  const t = tickets.get(socketId);
  const st = here(socketId);
  if (!t || !st || t.from !== st.id || Date.now() - t.at > TICKET_TTL_MS) return { error: "ticket" };
  tickets.delete(socketId);
  const to = STATIONS[t.to];
  logEvent(playerId, "subway_ride", { from: t.from, to: t.to, how: t.how });
  const pos = moveTo(socketId, to.exit.x, to.exit.y, "subway");
  return pos ? { to: to.id, ...pos } : { error: "not in town" };
}

/** Leaving town: an unused ticket is gone (no refunds, like a real one). */
export const forget = socketId => tickets.delete(socketId);
