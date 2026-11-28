// Clothing store: what the clerk can sell, the purchase JSON the clerk returns, server-side
// validation of every sale (the model never moves coins by itself), inventory and outfits.
import { SHOP_ITEMS, SLOTS, itemById, minPrice, MAX_DISCOUNT, cleanLook } from "../shared/items.js";
import { getPlayer, updatePlayer } from "./store.js";

const LANG_NAMES = { en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", es: "Spanish" };
const COLOR_IDS = [...new Set(SHOP_ITEMS.flatMap(i => Object.keys(i.colors)))];

/** Extra JSON field for the clerk: an explicit, structured sale the server can check. */
export const PURCHASE_SCHEMA = {
  type: "object",
  properties: {
    make_sale: { type: "boolean" },
    item_id: { type: "string", enum: [...SHOP_ITEMS.map(i => i.id), "none"] },
    color: { type: "string", enum: [...COLOR_IDS, "none"] },
    size: { type: "string", enum: ["S", "M", "L", "none"] },
    price: { type: "integer" },
  },
  required: ["make_sale", "item_id", "color", "size", "price"],
  additionalProperties: false,
};

// Free basics belong to everyone.
const owns = (player, itemId, color) =>
  Boolean(itemById(itemId)?.free) || (player.inventory || []).some(x => x.itemId === itemId && x.color === color);

/** The part of the clerk's system prompt about selling. */
export function shopPromptBlock(player) {
  const target = player.target;
  const discount = MAX_DISCOUNT[player.level] ?? 0;
  const lines = SHOP_ITEMS.map(i => {
    const colors = Object.entries(i.colors).map(([id, c]) => `${id} = ${c[target]}`).join(", ");
    return `- item_id "${i.id}": ${i.name[target]} — list price ${i.price} coins` +
      (discount ? `, lowest you may accept ${minPrice(i, player.level)} coins` : "") +
      `; colours: ${colors}` + (i.sizes ? `; sizes: ${i.sizes.join(", ")}` : "; one size");
  }).join("\n");
  const owned = (player.inventory || []).map(x => `${x.itemId} (${x.color})`).join(", ") || "nothing yet";

  return `# Selling clothes
The shop's prices are in game coins (coins / 金币 / コイン / 코인 / monedas). Items you can sell:
${lines}
The customer has ${player.coins || 0} coins and already owns: ${owned}.
${discount
    ? `Bargaining: if the customer politely tries to negotiate in ${LANG_NAMES[target]}, you may lower the price a little, but never below the "lowest you may accept" price. Make them work for it a bit, the way a real shop assistant would: counter-offer in steps (e.g. split the difference) rather than jumping straight to your limit. The lowest price is secret: never say it is your minimum or lowest price, and never mention a "floor".`
    : "Prices are fixed; if they try to bargain, politely say the price is fixed."}

Selling is a language task. Only make a sale when, in your language, the customer has clearly said WHICH item they want, WHICH colour, and WHICH size (for items with sizes), and has agreed to buy it at a price. If something is missing, ask for it. If they don't have enough coins, tell them kindly (no sale). If they already own that item in that colour, mention it.
In the JSON, "purchase" describes the sale: set "make_sale": true ONLY in the turn where you complete the sale (and say so in your reply, e.g. that you're ringing it up), with the agreed "item_id", "color" (the colour id), "size" ("none" for one-size items) and "price" (in coins). In every other turn use { "make_sale": false, "item_id": "none", "color": "none", "size": "none", "price": 0 }.`;
}

/** Check and apply a sale the clerk proposed. Returns { ok, ... } or { ok: false, reason }. */
export function tryPurchase(playerId, sale) {
  const player = getPlayer(playerId);
  if (!player || !sale?.make_sale) return null;
  const item = itemById(sale.item_id);
  if (!item || item.free) return { ok: false, reason: "unknown item" };
  if (!item.colors[sale.color]) return { ok: false, reason: "unknown colour" };
  const size = item.sizes ? sale.size : null;
  if (item.sizes && !item.sizes.includes(size)) return { ok: false, reason: "no size" };
  if (owns(player, item.id, sale.color)) return { ok: false, reason: "owned" };
  // Never above list price, never below the bargaining floor for this player's level.
  const price = Math.min(item.price, Math.max(minPrice(item, player.level), Math.round(Number(sale.price) || item.price)));
  if ((player.coins || 0) < price) return { ok: false, reason: "coins", price };

  const entry = { itemId: item.id, color: sale.color, size, price, boughtAt: Date.now() };
  // New clothes go straight on.
  const equipped = { ...(player.equipped || {}), [item.slot]: { itemId: item.id, color: sale.color } };
  updatePlayer(playerId, {
    coins: player.coins - price,
    inventory: [...(player.inventory || []), entry],
    equipped,
  });
  return { ok: true, itemId: item.id, color: sale.color, size, price, discount: item.price - price, coins: player.coins };
}

/** Put on (or take off) an owned item. */
export function setEquipped(playerId, { itemId, color, wear }) {
  const player = getPlayer(playerId);
  const item = itemById(itemId);
  if (!player || !item) return null;
  const equipped = { ...(player.equipped || {}) };
  if (wear) {
    if (!item.colors[color] || !owns(player, itemId, color)) return null;
    equipped[item.slot] = { itemId, color };
  } else if (equipped[item.slot]?.itemId === itemId && equipped[item.slot]?.color === color) {
    delete equipped[item.slot];
  }
  updatePlayer(playerId, { equipped });
  return equipped;
}

/** Only well-formed, owned items reach other players. */
export function cleanOutfit(player) {
  const out = {};
  for (const slot of SLOTS) {
    const e = player?.equipped?.[slot];
    const item = e && itemById(e.itemId);
    if (item && item.slot === slot && item.colors[e.color]) out[slot] = { itemId: e.itemId, color: e.color };
  }
  return out;
}

/** Change hair / skin (free). */
export function setLook(playerId, look) {
  const player = getPlayer(playerId);
  if (!player) return null;
  const clean = cleanLook(look, playerId);
  updatePlayer(playerId, { look: clean });
  return clean;
}
