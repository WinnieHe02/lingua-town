// Kumomaru Hobby (places/animestore.js): "Lantern Fox Patrol" goods (shared/anime.js).
// - The goods binder: player.goods [{ uid, id, at }] (can badges and Ichiban Kuji prizes); tradable
//   with 譲/求 trades (server/photocards.js, kind "goods").
// - What an item hands over (consumables with `goods`): "blindbox" a random can badge (1 in 12 the
//   secret one), "tokuten" the store bonus badge, "kuji" a draw from the shared Ichiban Kuji box.
// - The Ichiban Kuji box is shared by everyone in town (like the real one on the counter): 20 tickets
//   (A×1, B×2, C×5, D×12); whoever draws the last ticket also gets the Last One prize, then a new box
//   goes up. It's saved in kuji.json next to the database (data/kuji.json locally).
import { config } from "./config.js";
import { logError } from "./safeLog.js";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { GOODS, goodById, BLIND_BOX, SECRET_CHANCE, KUJI_BOX, KUJI_TIERS, ANIME_CHARS } from "../shared/anime.js";
import { countKuji } from "./gacha.js";

const MAX_GOODS = 200;
const FILE = path.join(path.dirname(config.dbFile), "kuji.json"); // (next to the database, so a hosted server keeps it on its disk)
const newUid = () => `g${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`;

/** Add a good to a player's binder. */
export function giveGood(playerId, goodId, source) {
  const player = getPlayer(playerId);
  if (!player || !goodById(goodId)) return null;
  const entry = { uid: newUid(), id: goodId, at: Date.now() };
  updatePlayer(playerId, { goods: [...(player.goods || []), entry].slice(-MAX_GOODS) });
  logEvent(playerId, "goods_get", { good: goodId, source });
  return entry;
}

// ---------------------------------------------------------------- Ichiban Kuji
let box = load();
function load() {
  try { const b = JSON.parse(fs.readFileSync(FILE, "utf8")); if (b?.left) return b; } catch { /* a new box */ }
  return { round: 1, left: { ...KUJI_BOX } };
}
function save() { try { fs.writeFileSync(FILE, JSON.stringify(box)); } catch (err) { logError("[kuji] save failed:", err); } }
export const kujiLeft = () => ({ round: box.round, left: { ...box.left }, total: Object.values(box.left).reduce((a, b) => a + b, 0) });

function drawKuji(playerId) {
  const tickets = Object.entries(box.left).flatMap(([t, k]) => Array(k).fill(t));
  const tier = tickets[crypto.randomInt(tickets.length)];
  box.left[tier]--;
  const last = Object.values(box.left).every(k => k === 0);
  const got = [giveGood(playerId, `kuji-${tier}`, "kuji")];
  const n = countKuji(playerId); // (the daily limit was checked before the till took the coins)
  logEvent(playerId, "kuji_draw", { tier, round: box.round, last, drawsToday: n, odds: Math.round((tickets.filter(t => t === tier).length / tickets.length) * 1000) / 10 });
  if (last) { // the last ticket: the Last One prize too, and a fresh box goes up
    got.push(giveGood(playerId, "kuji-last", "kuji"));
    box = { round: box.round + 1, left: { ...KUJI_BOX } };
  }
  save();
  return { got: got.filter(Boolean), tier, last };
}

/** What an item from the store hands over besides itself (consumables with `goods`). */
export function goodsFor(playerId, kind) {
  if (kind === "blindbox") {
    const id = Math.random() < SECRET_CHANCE ? "cb-akari-secret" : BLIND_BOX[crypto.randomInt(BLIND_BOX.length)];
    logEvent(playerId, "blindbox_open", { good: id });
    return { got: [giveGood(playerId, id, "blindbox")].filter(Boolean) };
  }
  if (kind === "tokuten") return { got: [giveGood(playerId, "cb-tsubaki-tokuten", "tokuten")].filter(Boolean) };
  if (kind === "kuji") return drawKuji(playerId);
  return null;
}

/** The goods in a player's binder (for the state the browser shows). */
export const goodsOf = player => (player?.goods || []).filter(g => goodById(g.id)).map(({ uid, id }) => ({ uid, id }));

/** The clerk's part of the system prompt: what's left in the Ichiban Kuji box right now. */
export function animeStoreBlock() {
  const k = kujiLeft();
  const tiers = Object.entries(k.left).map(([t, left]) => `${KUJI_TIERS[t].name.en}: ${left} of ${KUJI_BOX[t]} left`).join("; ");
  return `# The Ichiban Kuji box on the counter (right now; everyone in town draws from the same box)
${k.total} tickets left (${tiers}). Whoever draws the very last ticket also gets the Last One prize (${KUJI_TIERS.last.name.en}).
When someone draws, hand over item "kuji_ticket": the server draws the prize from the box (you don't choose it), and it goes into their goods binder. After handing it over, react to the prize only if they tell you what they got.
Each customer can draw at most 10 times a day (a store rule); the board by the gacha machines shows the odds and what's left.`;
}
