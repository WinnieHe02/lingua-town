// Tangible outcomes: what characters hand over (drinks, food, receipts, parcels, keys, leases),
// the player's bag, holding something in your hand, and eating / drinking for a small effect.
// The model only *proposes* a hand-over in its JSON; every id is checked against the catalogue,
// the number of hand-overs per conversation is capped, and coins only move here.
import { CONSUMABLES, consumableById, deliverableIds, EFFECTS, isEdible } from "../shared/consumables.js";
import { eventsNow } from "./events.js";
import { getPlayer, updatePlayer } from "./store.js";
import { homeById } from "./housing.js";
import { DELIVERY_PLACE_OF, handoverOf } from "../shared/places.js";
import { giveCard, drawCard } from "./photocards.js";
import { takeTicket, ticketReceipt } from "./ramen.js";
import { goodsFor } from "./anime.js";
import { kujiAllowed } from "./gacha.js";
import { logEvent } from "./analytics.js";

const MAX_ITEMS = 40;          // the bag holds this many things; the oldest food goes first
const MAX_DELIVERIES = 4;      // per conversation, so nobody can farm items or bonuses
export const FIX_BONUS = 10;   // coins for sorting out a wrong order in the target language
const LANG = { en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", es: "Spanish" };

// Which catalogue a character hands over from.
export const PLACE_OF = DELIVERY_PLACE_OF; // character id -> place, for characters who hand things over (places/<id>.js → handover)

export function deliverySchema(place) {
  return {
    type: "object",
    properties: {
      deliver: { type: "boolean" },
      item: { type: "string", enum: [...deliverableIds(place, eventsNow()), "none"] },
      matches_order: { type: "boolean" },
      receipt: { type: "string" },
    },
    required: ["deliver", "item", "matches_order", "receipt"],
    additionalProperties: false,
  };
}

/** The part of the system prompt about handing things over. */
export function deliveryPromptBlock(place, player) {
  const t = player.target;
  const own = CONSUMABLES.filter(c => c.place === place && (!c.event || eventsNow().includes(c.event))).map(c => `- "${c.id}": ${c.name[t]}`).join("\n");
  const food = Boolean(handoverOf(place)?.misorders); // food places where orders can be misheard
  const wrong = CONSUMABLES.filter(c => c.place === "wrong").map(c => `- "${c.id}": ${c.name.en}`).join("\n");
  return `# Handing things over
When you actually hand something to the person (the drink or food is ready${handoverOf(place)?.kind === "food" ? "" : ", or you give them a receipt, stamps or their parcel"}), fill in "item_delivered":
"deliver": true, "item": the id of what you hand over, and "receipt": a short receipt in ${LANG[t]} listing what YOU understood
(item, size, options, price in US dollars, or in coins where your menu uses coins), like a real receipt line, e.g. "1 × Large Iced Oat Latte, less ice — $5.00". Keep dish names as they are on your menu. At most 120 characters.
Things you can hand over:
${own}
${food ? `Funny wrong orders (only when you genuinely misunderstood a garbled order, not on purpose):
${wrong}
If their order was hard to understand (you'd rate it communication_score 1, or understood false), don't ask them to repeat:
like a busy real worker, make your best plausible guess and get it a bit wrong. Make what you THOUGHT they said: hand over that item (another menu item or a funny
wrong one) with a receipt showing your misheard version. If they tell you it isn't what they ordered, apologise and remake it,
then hand over the corrected item with a new receipt.
` : ""}"matches_order" is hidden from the person: be honest there (true if the item matches what they actually wanted).
Hand over each order once, usually right after confirming it (prepare it in your reply, e.g. "Here you go!").
In every other turn use { "deliver": false, "item": "none", "matches_order": true, "receipt": "" }.`;
}

/** Put a new thing in the player's bag (and in their hand). */
export function giveItem(playerId, id, { receipt = "", hold = true } = {}) {
  const player = getPlayer(playerId);
  if (!player || !consumableById(id)) return null;
  const item = { uid: `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, id, receipt: String(receipt).slice(0, 160), at: Date.now() };
  let items = [...(player.items || []), item];
  while (items.length > MAX_ITEMS) {
    const i = items.findIndex(x => isEdible(x.id));
    items.splice(i >= 0 ? i : 0, 1);
  }
  updatePlayer(playerId, { items, ...(hold ? { holding: item.uid } : {}) });
  return item;
}

/**
 * A hand-over the model proposed. Returns { item, receipt, fixed, bonus } or null.
 * Fix bonus: once per conversation, when a correct item follows a wrong one after the player spoke up.
 */
export function tryDeliver(session, delivery) {
  if (!delivery?.deliver) return null;
  const place = PLACE_OF[session.npcId];
  if (!place || !deliverableIds(place, eventsNow()).includes(delivery.item)) return null;
  session.deliveries = session.deliveries || [];
  if (session.deliveries.length >= MAX_DELIVERIES) return null;
  let id = delivery.item, receipt = delivery.receipt, matches = delivery.matches_order !== false;
  // Ichiban Kuji: at most 10 draws a day per player (checked before any coins move)
  if (consumableById(id)?.goods === "kuji" && !kujiAllowed(session.playerId)) { logEvent(session.playerId, "kuji_limit", {}); return { error: "limit" }; }
  // Some things are paid in coins (albums, pre-orders); the till checks first.
  const price = consumableById(id)?.coins || 0;
  if (price) {
    const p = getPlayer(session.playerId);
    if ((p.coins || 0) < price) return { error: "coins", price };
    updatePlayer(session.playerId, { coins: p.coins - price });
  }
  // A meal-ticket shop (Hoshimaru Ramen): only what's on a ticket, and the ticket is the receipt.
  if (handoverOf(place)?.tickets) {
    const t = takeTicket(session.playerId, id);
    if (t.error) return { error: t.error, item: id };
    receipt = ticketReceipt(t, getPlayer(session.playerId).target, receipt);
  }
  // A planned mix-up: the first thing handed over is always the misheard item (the server decides, not the model).
  // A planned mix-up counts only if the character really acted it out (said and handed over the misheard item);
  // otherwise it's cancelled for this conversation, so what they say and what you get always match.
  const misheard = Boolean(session.mishearAs && !session.deliveries.length && id === session.mishearAs);
  if (session.mishearAs && !misheard) session.mishearAs = null;
  if (misheard) matches = false;
  const prev = session.deliveries[session.deliveries.length - 1];
  // A fix only counts if the new item is really different, after the player spoke up.
  const fixed = Boolean(prev && !prev.matches && matches && id !== prev.id && session.playerTurns > prev.turn && !session.fixBonusPaid);
  const item = giveItem(session.playerId, id, { receipt });
  if (!item) return null;
  session.deliveries.push({ id, matches, turn: session.playerTurns });
  let bonus = 0;
  if (fixed) {
    session.fixBonusPaid = true;
    bonus = FIX_BONUS;
    const player = getPlayer(session.playerId);
    updatePlayer(session.playerId, { coins: (player.coins || 0) + bonus });
  }
  // An album holds a random member photocard (shared/kpop.js), straight into the binder.
  const version = consumableById(id)?.photocard;
  const card = version ? giveCard(session.playerId, drawCard(version), "album") : null;
  // Anime goods (server/anime.js): a blind box's can badge, the artbook's store bonus, an Ichiban Kuji prize
  const goods = consumableById(id)?.goods ? goodsFor(session.playerId, consumableById(id).goods) : null;
  return { item: { uid: item.uid, id: item.id }, receipt: item.receipt, fixed, bonus, kind: place, misheard, held: true, price,
    photocard: card ? { uid: card.uid, id: card.id } : null,
    goods: goods?.got?.length ? { got: goods.got.map(g => ({ uid: g.uid, id: g.id })), tier: goods.tier || null, last: Boolean(goods.last) } : null };
}

// The lease and key from a rental, written by the server in the target language.
const LEASE = {
  en: "LEASE · Maple Apartments\nFlat {unit} · {home}\nMove-in fee: {price} coins\nQuiet hours 22:00–7:00 · No smoking\nTenant: {name}",
  zh: "租约 · 枫叶公寓\n{unit}号房 · {home}\n入住费：{price} 金币\n安静时间 22:00–7:00 · 禁止吸烟\n租客：{name}",
  ja: "賃貸契約書・メープル荘\n{unit}号室・{home}\n入居費：{price} コイン\n静かにする時間 22:00〜7:00・禁煙\n入居者：{name}",
  ko: "임대 계약서 · 메이플 아파트\n{unit}호 · {home}\n입주비: {price} 코인\n조용히 하는 시간 22:00–7:00 · 금연\n세입자: {name}",
  es: "CONTRATO · Apartamentos Arce\nPiso {unit} · {home}\nEntrada: {price} monedas\nSilencio 22:00–7:00 · Prohibido fumar\nInquilino: {name}",
};
const KEY = { en: "Flat {unit}", zh: "{unit}号房", ja: "{unit}号室", ko: "{unit}호", es: "Piso {unit}" };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

export function handOverLease(playerId, rental) {
  const player = getPlayer(playerId);
  const t = player.target;
  const vars = { unit: rental.unit, price: rental.price, name: player.name, home: homeById(rental.home)?.name[t] ?? rental.home };
  const lease = giveItem(playerId, "lease", { receipt: fill(LEASE[t], vars), hold: false });
  const key = giveItem(playerId, "flat_key", { receipt: fill(KEY[t], vars), hold: true });
  return [[lease, false], [key, true]].filter(([x]) => x).map(([x, held]) => ({ item: { uid: x.uid, id: x.id }, receipt: x.receipt, kind: "apartments", held }));
}

/** Hold something from the bag (or nothing). */
export function holdItem(playerId, uid) {
  const player = getPlayer(playerId);
  if (!player) return null;
  if (uid && !(player.items || []).some(x => x.uid === uid)) return null;
  updatePlayer(playerId, { holding: uid || null });
  return true;
}

/** Eat or drink something: it leaves the bag and gives a small effect. */
export function useItem(playerId, uid) {
  const player = getPlayer(playerId);
  const item = (player?.items || []).find(x => x.uid === uid);
  if (!item || !isEdible(item.id)) return null;
  if (item.readyAt && item.readyAt > Date.now()) return { notReady: true, readyAt: item.readyAt }; // ramyeon still soaking
  const effectId = consumableById(item.id).effect;
  const effect = EFFECTS[effectId];
  const until = Date.now() + effect.ms;
  updatePlayer(playerId, {
    items: player.items.filter(x => x.uid !== uid),
    holding: player.holding === uid ? null : player.holding,
    ...(effect.speed ? { boost: { speed: effect.speed, until } } : {}),
  });
  return { effect: effectId, emoji: effect.emoji, until, speed: effect.speed || 1, id: item.id };
}

/** Give something from your bag to another player (e.g. the free half of a 1+1). */
export function giveToPlayer(fromId, uid, toId, fromName) {
  const from = getPlayer(fromId), to = getPlayer(toId);
  const item = (from?.items || []).find(x => x.uid === uid);
  if (!item || !to) return null;
  updatePlayer(fromId, { items: from.items.filter(x => x.uid !== uid), holding: from.holding === uid ? null : from.holding });
  const note = `🎁 ${fromName}`;
  const moved = { ...item, receipt: item.receipt ? `${note}\n${item.receipt}` : note, at: Date.now() };
  updatePlayer(toId, { items: [...(to.items || []), moved].slice(-MAX_ITEMS) });
  return moved;
}

/** Walking speed multiplier right now (checked by the server's movement validation too). */
export function speedOf(player) {
  return player?.boost && player.boost.until > Date.now() ? player.boost.speed : 1;
}

/** For the player's own state. */
export function bagState(player) {
  return {
    items: (player.items || []).map(({ uid, id, receipt, at, readyAt }) => ({ uid, id, receipt, at, ...(readyAt > Date.now() ? { readyAt } : {}) })),
    holding: player.holding || null,
    boost: player.boost && player.boost.until > Date.now() ? player.boost : null,
  };
}

/** What others see in your hand. */
export function heldId(player) {
  return (player?.items || []).find(x => x.uid === player.holding)?.id || null;
}
