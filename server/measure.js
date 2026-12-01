// Where players spend their time (research measures, from the server's own record of positions):
//   district_enter / district_exit  every time someone crosses into or out of a district (K-Town, Little
//                                   Tokyo, the main town), joining or leaving town included; exits carry the
//                                   time spent. `how`: "walk" (through K-Town's gate), "subway" (the only way
//                                   to Little Tokyo), "friend" (jumped to a friend), "join" / "leave".
//   place_visit                     one event per visit to a place (a shop, a counter, the plaza, a street…)
//                                   with the time spent; walking straight through (< 3 s) isn't counted
// Times come with "active" seconds too: long stretches without moving (over 2 minutes, e.g. a
// forgotten tab) are taken out. When the server stops, open stays are closed (reason "server stopped").
import { placeOf } from "../shared/world.js";
import { logError } from "./safeLog.js";
import { districtOf } from "../shared/places.js";
import { logEvent } from "./analytics.js";
import { getPlayer, updatePlayer } from "./store.js";

const MIN_VISIT_S = 3;
const IDLE_AFTER_MS = 120_000;
const tracked = new Map(); // socketId -> { playerId, place, district, placeSince, districtSince, placeIdle, districtIdle, lastMove }

const secs = ms => Math.round(ms / 100) / 10;

function closePlace(t, now) {
  const ms = now - t.placeSince;
  if (ms >= MIN_VISIT_S * 1000) {
    const active = secs(Math.max(0, ms - t.placeIdle));
    logEvent(t.playerId, "place_visit", { place: t.place, district: t.district, seconds: secs(ms), activeSeconds: active });
    // the player's own total per place (server/tasks.js: time spent nudges interests)
    const p = getPlayer(t.playerId);
    if (p && active > 0) updatePlayer(t.playerId, { placeTime: { ...(p.placeTime || {}), [t.place]: Math.round(((p.placeTime || {})[t.place] || 0) + active) } });
  }
}

function closeDistrict(t, now, to, reason) {
  const ms = now - t.districtSince;
  logEvent(t.playerId, "district_exit", { district: t.district, to, reason, how: HOW[reason] || "leave", seconds: secs(ms), activeSeconds: secs(Math.max(0, ms - t.districtIdle)) });
}

/** Someone came into town (or reconnected) at this spot. */
export function trackJoin(socketId, playerId, x, y) {
  if (tracked.has(socketId)) return;
  const now = Date.now();
  const t = { playerId, place: placeOf(x, y).id, district: districtOf(x, y), placeSince: now, districtSince: now, placeIdle: 0, districtIdle: 0, lastMove: now };
  tracked.set(socketId, t);
  logEvent(playerId, "district_enter", { district: t.district, from: null, reason: "joined", how: "join" });
}

const HOW = { walked: "walk", subway: "subway", friend: "friend" };
/** An accepted move (reason: "walked", or "subway" / "friend" when the server moved them). */
// Things that want to know when someone walks (or rides) into a district (server/tasks.js: local tasks first).
const districtListeners = new Set();
export const onDistrictEnter = fn => districtListeners.add(fn);
/** The district a player is in right now ("main", "ktown", "littletokyo"), or null if they're not in town. */
export function districtOfPlayer(playerId) {
  for (const t of tracked.values()) if (t.playerId === playerId) return t.district;
  return null;
}

export function trackMove(socketId, x, y, reason = "walked") {
  const t = tracked.get(socketId);
  if (!t) return;
  const now = Date.now();
  const gap = now - t.lastMove;
  if (gap > IDLE_AFTER_MS) { t.placeIdle += gap - IDLE_AFTER_MS; t.districtIdle += gap - IDLE_AFTER_MS; }
  t.lastMove = now;
  const place = placeOf(x, y).id, district = districtOf(x, y);
  if (place !== t.place) {
    closePlace(t, now);
    Object.assign(t, { place, placeSince: now, placeIdle: 0 });
  }
  if (district !== t.district) {
    closeDistrict(t, now, district, reason);
    logEvent(t.playerId, "district_enter", { district, from: t.district, reason, how: HOW[reason] || reason });
    Object.assign(t, { district, districtSince: now, districtIdle: 0 });
    for (const fn of districtListeners) { try { fn(t.playerId, district); } catch (err) { logError("[district] listener:", err); } }
  }
}

/** Someone left town (closed the tab, lost connection, logged out). */
export function trackLeave(socketId) {
  const t = tracked.get(socketId);
  if (!t) return;
  tracked.delete(socketId);
  close(t, "left");
}

function close(t, reason) {
  const now = Date.now();
  const gap = now - t.lastMove;
  if (gap > IDLE_AFTER_MS) { t.placeIdle += gap - IDLE_AFTER_MS; t.districtIdle += gap - IDLE_AFTER_MS; }
  closePlace(t, now);
  closeDistrict(t, now, null, reason);
}

/** The server is stopping (or restarting): close every open stay first, so its time isn't lost. */
function closeAll(reason) {
  for (const [socketId, t] of tracked) {
    tracked.delete(socketId);
    close(t, reason);
  }
}
// (before store.js's handler, which saves and exits)
for (const sig of ["SIGINT", "SIGTERM"]) process.prependOnceListener(sig, () => closeAll("server stopped"));
