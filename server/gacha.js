// Kumomaru Hobby's gacha machines and the coin change (shared/gacha.js). The server checks everything:
// you're standing at the machines, you have the 100-yen coins, the daily limit, and the draw itself
// (by the odds shown on the machine). In-game coins only, never real money.
// - 100-yen coins (player.yen100) come only from the clerk (両替): she sets `exchange_coins` in her reply
//   and the server swaps that many in-game coins (server/npcBrain.js → exchange()).
// - Daily limits: player.pulls = { day, gacha, kuji } (the player's own calendar day); 10 gacha pulls and 10 Ichiban Kuji draws.
import crypto from "node:crypto";
import { getPlayer, updatePlayer } from "./store.js";
import { logEvent } from "./analytics.js";
import { positionOf } from "./multiplayer.js";
import { giveGood, kujiLeft } from "./anime.js";
import { MACHINES, machineById, nearGacha, GACHA_DAILY, KUJI_DAILY, EXCHANGE_RATE, EXCHANGE_MAX, today } from "../shared/gacha.js";
const dayOf = player => today(Date.now(), player?.tz); // (the player's own day: player.tz from the browser, server/index.js)
import { KUJI_BOX } from "../shared/anime.js";

/** Today's pulls: { gacha, kuji } (a new day starts from zero). */
export function pullsToday(player) {
  const p = player?.pulls;
  return p?.day === dayOf(player) ? { gacha: p.gacha || 0, kuji: p.kuji || 0 } : { gacha: 0, kuji: 0 };
}
function countPull(playerId, kind) {
  const p = pullsToday(getPlayer(playerId));
  p[kind]++;
  updatePlayer(playerId, { pulls: { day: dayOf(getPlayer(playerId)), ...p } });
  return p[kind];
}
/** Can this player draw another Ichiban Kuji ticket today? (checked before the till takes the coins) */
export const kujiAllowed = playerId => pullsToday(getPlayer(playerId)).kuji < KUJI_DAILY;
/** One kuji draw happened (server/anime.js calls this). */
export const countKuji = playerId => countPull(playerId, "kuji");

/** What the machines' panel shows: your 100-yen coins, today's pulls and limits, and the kuji board. */
export function view(socketId, playerId) {
  const player = getPlayer(playerId);
  const pos = positionOf(socketId);
  const k = kujiLeft();
  return {
    ok: true, near: Boolean(pos && nearGacha(pos.x, pos.y)),
    yen100: player.yen100 || 0, coins: player.coins || 0,
    pulls: pullsToday(player), limits: { gacha: GACHA_DAILY, kuji: KUJI_DAILY },
    kuji: { round: k.round, left: k.left, box: KUJI_BOX, total: k.total },
  };
}

/** Turn the handle: pay the machine's price in 100-yen coins and get one capsule (by the odds). */
export function pull(socketId, playerId, machineId) {
  const pos = positionOf(socketId);
  if (!pos || !nearGacha(pos.x, pos.y)) return { error: "far" };
  const m = machineById(machineId);
  if (!m) return { error: "invalid" };
  const player = getPlayer(playerId);
  const done = pullsToday(player).gacha;
  if (done >= GACHA_DAILY) { logEvent(playerId, "gacha_limit", { machine: m.id }); return { error: "limit" }; }
  if ((player.yen100 || 0) < m.price) return { error: "yen100", price: m.price };
  // the draw: a random number against the odds printed on the machine
  let r = crypto.randomInt(10000) / 100;
  let item = m.items[m.items.length - 1];
  for (const i of m.items) { if (r < i.odds) { item = i; break; } r -= i.odds; }
  updatePlayer(playerId, { yen100: player.yen100 - m.price });
  const n = countPull(playerId, "gacha");
  const good = giveGood(playerId, item.id, "gacha");
  const dup = (getPlayer(playerId).goods || []).filter(g => g.id === item.id).length > 1;
  logEvent(playerId, "gacha_pull", { machine: m.id, item: item.id, rare: Boolean(item.rare), price: m.price, pullsToday: n, duplicate: dup });
  return { ok: true, item: { uid: good.uid, id: item.id }, rare: Boolean(item.rare), duplicate: dup, yen100: getPlayer(playerId).yen100, pulls: pullsToday(getPlayer(playerId)) };
}

/**
 * The clerk changed coins (her reply's `exchange_coins`): that many in-game coins become 100-yen coins.
 * Checked here: a sensible number, and enough coins. Returns { n, yen100 } or { error }.
 */
export function exchange(session, n) {
  const want = Math.max(0, Math.min(EXCHANGE_MAX, Math.round(Number(n) || 0)));
  if (!want) return null;
  const player = getPlayer(session.playerId);
  const cost = want * EXCHANGE_RATE;
  if ((player.coins || 0) < cost) return { error: "coins", n: want };
  updatePlayer(session.playerId, { coins: player.coins - cost, yen100: (player.yen100 || 0) + want });
  session.exchanged = (session.exchanged || 0) + want;
  logEvent(session.playerId, "coin_exchange", { n: want, cost, task: session.task?.templateId || null, target: player.target, level: player.level });
  return { n: want, yen100: getPlayer(session.playerId).yen100 };
}

/** The clerk's part of the prompt about changing coins. */
export function exchangeBlock(player) {
  return `# Changing coins for the gacha machines (両替)
The gacha machines outside on the street, in front of the shop just left of the door, take ONLY 100-yen coins (100円玉). If the customer asks you to change coins (in Japanese typically 「両替できますか？」 / 「100円玉に替えてもらえますか？」), you can: ${EXCHANGE_RATE} of their coins = one 100-yen coin, up to ${EXCHANGE_MAX} at a time. Ask how many if they don't say. In the turn you hand the 100-yen coins over, set "exchange_coins" to that number (otherwise 0). They have ${player.coins || 0} coins and ${player.yen100 || 0} 100-yen coins now. A gacha costs 2–3 100-yen coins (the prices and the odds are printed on each machine).`;
}
