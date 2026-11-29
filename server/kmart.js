// Dalbit 24, the Korean convenience store in K-Town (places/kmart.js → store).
//
// A self-service store: players take things off the shelves into a basket (kept here, on the server),
// bring them to the till and talk to the clerk, who rings up exactly what's in the basket. The server
// works out the bill: 1+1 deals (an odd number gets the free one added), the bag (costs extra) and
// the receipt (in the language being learned, in US dollars: Koreatown, Los Angeles). Then the hot water /
// microwave corner turns a cup ramyeon or a cold lunchbox into something ready to eat, and players
// eating at the same time are told they're eating together.
import { placeById } from "../shared/places.js";
import { placeOf } from "../shared/world.js";
import { consumableById } from "../shared/consumables.js";
import { money, sum } from "../shared/money.js";
import { getPlayer, updatePlayer } from "./store.js";
import { giveItem } from "./deliveries.js";
import { positionOf, notifyPlayer, nameOf, onLeaveTown } from "./multiplayer.js";
import { logEvent, pseudonym } from "./analytics.js";

const PLACE = placeById("kmart");
const STORE = PLACE?.store;
export const KMART_CLERK = PLACE?.characters?.[0]?.id || "kmartclerk";
const EAT_TOGETHER_MS = 90_000;
const TOLERANCE = 30; // the server's positions lag a little behind the browser's

const baskets = new Map(); // playerId -> [item ids]
const inStore = pos => Boolean(pos) && placeOf(pos.x, pos.y).id === "kmart";
const near = (pos, spot, reach) => pos && Math.hypot(pos.x - spot.x, pos.y - spot.y) <= reach + TOLERANCE;
const nameIn = (id, lang) => consumableById(id)?.name?.[lang] || id;

export const basketOf = playerId => baskets.get(playerId) || [];

/** Take something off a shelf (you have to be at that shelf). */
export function take(socketId, playerId, { shelf, item }) {
  if (!STORE) return { error: "none" };
  const s = STORE.shelves.find(x => x.id === shelf);
  if (!s || !s.items.includes(item)) return { error: "item" };
  if (!near(positionOf(socketId), s, STORE.shelfReach)) return { error: "far" };
  const basket = basketOf(playerId);
  if (basket.length >= STORE.basketMax) return { error: "full" };
  baskets.set(playerId, [...basket, item]);
  logEvent(playerId, "kmart_take", { item, shelf, basket: basket.length + 1 });
  return { basket: basketOf(playerId) };
}

/** Put one thing back (by its place in the basket). */
export function drop(playerId, { index }) {
  const basket = [...basketOf(playerId)];
  if (!(index >= 0 && index < basket.length)) return { error: "item" };
  basket.splice(index, 1);
  baskets.set(playerId, basket);
  return { basket };
}

/** Leaving the store (or town) without paying: everything goes back on the shelves. */
export function putBack(playerId) {
  const had = basketOf(playerId).length;
  baskets.delete(playerId);
  if (had) logEvent(playerId, "kmart_putback", { items: had });
  return { basket: [] };
}

// ---------------------------------------------------------------- the bill
const LABEL = {
  en: { store: "DALBIT 24", promo: "1+1 discount", bag: "Bag", total: "TOTAL", thanks: "Thank you!", reprint: "REPRINT" },
  zh: { store: "月光24便利店", promo: "买一送一优惠", bag: "购物袋", total: "合计", thanks: "谢谢惠顾！", reprint: "重新打印" },
  ja: { store: "タルビッ24", promo: "1+1割引", bag: "レジ袋", total: "合計", thanks: "ありがとうございました！", reprint: "再発行" },
  ko: { store: "달빛24 편의점", promo: "1+1 할인", bag: "봉투", total: "합계", thanks: "감사합니다!", reprint: "재발행" },
  es: { store: "DALBIT 24", promo: "Descuento 1+1", bag: "Bolsa", total: "TOTAL", thanks: "¡Gracias!", reprint: "REIMPRESIÓN" },
};

/**
 * The bill for a basket. 1+1 items come in pairs: an odd number gets the free one added.
 * promo: false = the till "forgets" the discount (the Advanced task). Prices in US dollars.
 */
export function bill(ids, lang, { bag = false, promo = true } = {}) {
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  const lines = [];
  for (const [id, qty] of counts) {
    const item = consumableById(id);
    const price = item?.prices?.en ?? 0; // (US dollars: the store is in LA's Koreatown)
    const pair = item?.promo === "1+1";
    const units = pair && qty % 2 ? qty + 1 : qty; // the free one is added
    const free = pair ? units / 2 : 0;
    lines.push({ id, units, price, free, promo: pair, amount: sum([price * units, promo ? -price * free : 0]), discount: promo ? price * free : 0 });
  }
  const bagPrice = bag ? STORE.bag.prices.en : 0;
  const total = sum([...lines.map(l => l.amount), bagPrice]);
  return { lines, bag, bagPrice, total, lang, promoApplied: promo };
}

/** The receipt as text (the language being learned). */
export function receiptText(b, { reprint = false } = {}) {
  const L = LABEL[b.lang] || LABEL.en;
  const m = v => money(v, b.lang);
  const out = [`${L.store}${reprint ? ` · ${L.reprint}` : ""}`];
  for (const l of b.lines) {
    out.push(`${nameIn(l.id, b.lang)} ×${l.units}  ${m(l.price * l.units)}`);
    if (l.promo && b.promoApplied) out.push(`  ${L.promo}  −${m(l.discount)}`);
  }
  if (b.bag) out.push(`${L.bag}  ${m(b.bagPrice)}`);
  out.push(`${L.total}  ${m(b.total)}`, L.thanks);
  return out.join("\n");
}

// ---------------------------------------------------------------- the clerk
export const CHECKOUT_SCHEMA = {
  type: "object",
  properties: {
    ring_up: { type: "boolean" },
    bag: { type: "boolean" },
    receipt: { type: "boolean" },
    fix_receipt: { type: "boolean" },
  },
  required: ["ring_up", "bag", "receipt", "fix_receipt"],
  additionalProperties: false,
};

/** What the clerk knows about the counter right now (for the system prompt). */
export function clerkBlock(session, player) {
  const t = player.target;
  const basket = basketOf(session.playerId);
  const m = v => money(v, t);
  const L = [];
  L.push("# The till (most important)");
  if (basket.length) {
    const b = bill(basket, t), bb = bill(basket, t, { bag: true });
    L.push("On the counter, the customer has put (from their basket):");
    for (const l of b.lines) {
      const brought = basket.filter(x => x === l.id).length;
      L.push(`- ${brought} × ${nameIn(l.id, t)} (${m(l.price)} each)${l.promo ? `: on 1+1. ${brought % 2 ? `They brought an odd number, so tell them it's 1+1 and they get one more free (in Korean e.g. "1+1이에요. 하나 더 가져오세요"); the till adds it for them.` : "Pairs: every second one is free."}` : ""}`);
    }
    L.push(`Total: ${m(b.total)} without a bag, ${m(bb.total)} with a bag (a bag costs ${m(STORE.bag.prices.en)} extra).`);
    L.push(`Before ringing up, ask whether they need a bag (it costs extra) and whether they want the receipt (in Korean, clerks often ask "영수증 버려 드릴까요?"). Then fill "checkout": ring_up true, bag and receipt = their answers (if they didn't say, false), and tell them the total. Ring up once.`);
  } else {
    L.push("The counter is empty: the customer hasn't brought anything from the shelves yet. This is a self-service store: if they ask for something, tell them where it is (fridge at the back: banana milk, triangle kimbap, lunchboxes; middle shelf: cup ramyeon; front shelf: snacks) and that they take it to the till. Don't ask about bags or receipts yet, and never ring up when the counter is empty (ring_up false).");
  }
  const last = session.checkouts?.[session.checkouts.length - 1];
  if (last) L.push(`You already rang up: ${last.lines.map(l => `${l.units} × ${nameIn(l.id, t)}`).join(", ")}${last.bag ? " + a bag" : ""}, total ${m(last.total)}. Don't ring that up again.`);
  if (last?.glitched && !session.receiptFixed) {
    L.push(`(Hidden: the till charged full price for the 1+1 items; the right total is ${m(bill(last.ids, t, { bag: last.bag }).total)}. You didn't notice. If the customer points it out, check, apologise and set fix_receipt true; otherwise false.)`);
  }
  L.push(`The hot water and microwave are self-service in the corner by the left wall; customers eat at the window counter. In every turn without a sale use { "ring_up": false, "bag": false, "receipt": false, "fix_receipt": false }.`);
  return L.join("\n");
}

/**
 * The clerk's "checkout" from a turn. Returns what happened (for the browser) or null.
 * { items: [{uid,id}], receipt (text), total (text), bag, kept, glitched, fixed, free: [ids] }
 */
export function ringUp(session, player, checkout) {
  if (!STORE || !checkout) return null;
  const t = player.target;
  session.checkouts = session.checkouts || [];
  const last = session.checkouts[session.checkouts.length - 1];
  // The Advanced task: the customer spotted the missing 1+1 discount.
  if (checkout.fix_receipt && last?.glitched && !session.receiptFixed) {
    session.receiptFixed = true;
    const b = bill(last.ids, t, { bag: last.bag });
    const text = receiptText(b, { reprint: true });
    const r = giveItem(session.playerId, "kmart_receipt", { receipt: text, hold: false });
    logEvent(session.playerId, "kmart_receipt_fixed", { target: t, level: player.level });
    return { fixed: true, receipt: text, total: money(b.total, t), items: [], kept: Boolean(r), receiptItem: r ? { uid: r.uid, id: r.id } : null };
  }
  if (!checkout.ring_up) return null;
  const basket = basketOf(session.playerId);
  if (!basket.length) return { error: "empty" };
  if (session.checkouts.length >= 3) return null;
  const glitched = session.task?.till === "no-promo" && !session.glitchUsed && basket.some(id => consumableById(id)?.promo);
  if (glitched) session.glitchUsed = true;
  const b = bill(basket, t, { bag: Boolean(checkout.bag), promo: !glitched });
  const text = receiptText(b);
  // everything goes into the bag; you hold the last thing
  const units = b.lines.flatMap(l => Array(l.units).fill(l.id));
  const given = units.map((id, i) => giveItem(session.playerId, id, { hold: i === units.length - 1 })).filter(Boolean);
  const keep = Boolean(checkout.receipt) || glitched; // you need the receipt to check it
  const r = keep ? giveItem(session.playerId, "kmart_receipt", { receipt: text, hold: false }) : null;
  baskets.delete(session.playerId);
  const free = b.lines.filter(l => l.promo).flatMap(l => Array(l.free).fill(l.id));
  session.checkouts.push({ ids: basket, lines: b.lines, bag: b.bag, total: b.total, glitched });
  logEvent(session.playerId, "kmart_checkout", {
    items: basket, units: units.length, free: free.length, bag: b.bag, receipt: Boolean(checkout.receipt),
    total: b.total, currency: t, glitched, task: session.task?.templateId || null,
  });
  return {
    items: given.map(x => ({ uid: x.uid, id: x.id })),
    free, bag: b.bag, kept: Boolean(r), glitched,
    receipt: text, total: money(b.total, t),
    receiptItem: r ? { uid: r.uid, id: r.id } : null,
  };
}

/** A convenience-store task only counts with a real sale (the right kind of thing), or a fixed receipt. */
const NEEDS = {
  "kmart-ramyeon": id => id.startsWith("ramyeon"),
  "kmart-microwave": id => id === "dosirak",
  "kmart-oneplusone": id => Boolean(consumableById(id)?.promo),
  "kmart-banana": id => id === "banana_milk",
  "kmart-help": id => id === "ramyeon_mild",
};
export function taskOutcomeOk(session) {
  if (session.task?.till) return Boolean(session.receiptFixed);
  const need = NEEDS[session.task?.templateId] || (() => true);
  return (session.checkouts || []).some(c => c.ids.some(need));
}

// ---------------------------------------------------------------- hot water, microwave, the window
/** Pour hot water on a cup ramyeon / heat a lunchbox (at the corner). */
export function cook(socketId, playerId, uid) {
  if (!STORE) return { error: "none" };
  const player = getPlayer(playerId);
  const item = (player?.items || []).find(x => x.uid === uid);
  const how = consumableById(item?.id)?.cook;
  if (!how) return { error: "item" };
  if (!near(positionOf(socketId), STORE.corner, STORE.corner.reach)) return { error: "far" };
  const readyAt = Date.now() + (STORE.cookMs[how.at] || 10_000);
  const items = player.items.map(x => (x.uid === uid ? { ...x, id: how.into, readyAt } : x));
  updatePlayer(playerId, { items, holding: uid });
  logEvent(playerId, "kmart_cook", { item: item.id, at: how.at });
  return { ok: true, at: how.at, into: how.into, readyAt };
}

const eaters = []; // [{ playerId, at }] who ate in the store lately
/** Someone ate something in the store: anyone else who ate there in the last minute and a half is eating with them. */
export function afterEat(socketId, playerId, itemId) {
  if (!inStore(positionOf(socketId)) || consumableById(itemId)?.place !== "kmart") return;
  const now = Date.now();
  while (eaters.length && now - eaters[0].at > EAT_TOGETHER_MS) eaters.shift();
  const partners = [...new Set(eaters.filter(e => e.playerId !== playerId).map(e => e.playerId))];
  eaters.push({ playerId, at: now });
  const atWindow = near(positionOf(socketId), STORE.window, STORE.window.reach);
  for (const other of partners) {
    notifyPlayer(other, "kmart:together", { name: nameOf(playerId) });
    notifyPlayer(playerId, "kmart:together", { name: nameOf(other) });
    logEvent(playerId, "kmart_eat_together", { with: pseudonym(other), item: itemId, window: atWindow });
  }
}

queueMicrotask(() => onLeaveTown(playerId => putBack(playerId))); // (once every module has loaded)
