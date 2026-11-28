// Renting a flat at Maple Apartments: what the building manager can offer, the extra JSON the
// manager returns, and server-side checks (the model never moves coins by itself).
// A home is a one-time move-in fee in coins; you get your own flat number, shown to everyone.
import { getPlayer, updatePlayer, allPlayers } from "./store.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const HOMES = [
  { id: "studio", price: 120, floor: 2, size: "20 m²", name: n("studio", "单间", "ワンルーム", "원룸", "estudio") },
  { id: "onebed", price: 200, floor: 3, size: "35 m²", name: n("one-bedroom flat", "一室一厅", "1LDK", "투룸", "piso de un dormitorio") },
  { id: "balcony", price: 260, floor: 4, size: "45 m² + balcony", name: n("flat with a balcony", "带阳台的两居室", "ベランダ付きの2LDK", "발코니 있는 집", "piso con balcón") },
];
export const homeById = id => HOMES.find(h => h.id === id);

/** Extra JSON field for the building manager: an explicit, structured rental the server can check. */
export const RENTAL_SCHEMA = {
  type: "object",
  properties: {
    make_rental: { type: "boolean" },
    home: { type: "string", enum: [...HOMES.map(h => h.id), "none"] },
  },
  required: ["make_rental", "home"],
  additionalProperties: false,
};

const LANG = { en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", es: "Spanish" };

/** The part of the manager's system prompt about renting. */
export function rentalPromptBlock(player) {
  const t = player.target;
  const current = player.home ? `${homeById(player.home.type)?.name.en} (flat ${player.home.unit})` : "nowhere here yet";
  return `# Renting flats
Flats you can rent out (a one-time move-in fee in game coins, which covers the whole lease):
${HOMES.map(h => `- home "${h.id}": ${h.name[t]} on floor ${h.floor}, ${h.size} — move-in fee ${h.price} coins`).join("\n")}
House rules (explain when asked): quiet hours 22:00–7:00; burnable rubbish Monday and Thursday, recycling Wednesday; no smoking;
small pets are OK if they tell you first; overnight guests are fine, just let you know; the laundry room is in the basement (7:00–22:00);
parcels for tenants are kept at your desk. Repairs: you can send the repair person the same or next day.
The person has ${player.coins || 0} coins and currently lives ${current}.

Renting is a language task. Only rent out a flat when, in ${LANG[t]}, they have clearly said WHICH flat they want, know the fee,
and agree to move in. If they can't afford it, say so kindly and suggest a cheaper flat or coming back later (no rental).
If they already live here, they can move to a different kind of flat (the fee is charged again).
In the JSON, "rental" describes it: set "make_rental": true with the "home" id ONLY in the turn where you hand over the keys
(and say so in your reply). In every other turn use { "make_rental": false, "home": "none" }.`;
}

/** Check and apply a rental the manager proposed. Returns { ok, ... } or { ok: false, reason }. */
export function tryRental(playerId, rental) {
  const player = getPlayer(playerId);
  if (!player || !rental?.make_rental) return null;
  const home = homeById(rental.home);
  if (!home) return { ok: false, reason: "unknown" };
  if (player.home?.type === home.id) return { ok: false, reason: "same" };
  if ((player.coins || 0) < home.price) return { ok: false, reason: "coins", price: home.price };
  // Flat numbers: floor + a running number for that kind of flat (e.g. 201, 202 …).
  const taken = new Set(allPlayers().map(p => p.home?.unit).filter(Boolean));
  let unit = home.floor * 100 + 1;
  while (taken.has(String(unit))) unit++;
  const homeInfo = { type: home.id, unit: String(unit), since: new Date().toISOString() };
  updatePlayer(playerId, { coins: player.coins - home.price, home: homeInfo });
  return { ok: true, home: home.id, unit: homeInfo.unit, price: home.price, coins: player.coins };
}

/** What other players may see about someone's home. */
export const publicHome = player => (player?.home ? { type: player.home.type, unit: player.home.unit } : null);
