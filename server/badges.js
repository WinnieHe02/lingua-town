// Badges (shared/badges.js has the list): awarding them (saved with the date), the player's pick
// for their name tag, and, once at start-up, filling in what older saves are missing.
import { getPlayer, updatePlayer, allPlayers } from "./store.js";
import { logEvent } from "./analytics.js";
import { db } from "./db.js";
import { BADGES, badgeById, shownBadgeOf } from "../shared/badges.js";

let notify = () => {};
/** multiplayer.js tells us how to reach a player and refresh their name tag for everyone. */
export function onBadge(fn) { notify = fn; }

/** Give a player a badge. Returns true if it's new (they get the pop-up and everyone sees the tag change). */
export function award(playerId, id, at = Date.now()) {
  const player = getPlayer(playerId);
  if (!player || !badgeById(id)) return false;
  const has = (player.badges || []).includes(id);
  const badgeDates = { ...(player.badgeDates || {}) };
  if (has && badgeDates[id]) return false;
  badgeDates[id] ||= at;
  updatePlayer(playerId, { badges: [...new Set([...(player.badges || []), id])], badgeDates });
  if (has) return false;
  logEvent(playerId, "badge_earned", { badge: id });
  notify(playerId, id);
  return true;
}

/** Choose the badge on your name tag ("" for none). */
export function showBadge(playerId, id) {
  const player = getPlayer(playerId);
  if (!player) return { error: "invalid" };
  if (id && !(player.badges || []).includes(id)) return { error: "not yours" };
  updatePlayer(playerId, { shownBadge: id || "" });
  logEvent(playerId, "badge_shown", { badge: id || null });
  return { badges: badgesView(playerId) };
}

/** What the Badges tab shows: every badge, earned (with its date) or not, and which one is shown. */
export function badgesView(playerId) {
  const player = getPlayer(playerId);
  const dates = player?.badgeDates || {};
  return {
    earned: (player?.badges || []).filter(id => badgeById(id)).map(id => ({ id, at: dates[id] || null })),
    shown: shownBadgeOf(player),
    all: BADGES.map(b => b.id),
  };
}

// ---------------------------------------------------------------- older saves
// Badges used to be saved without a date, and the first-task and trading badges are new: give
// everyone what they've already earned, dated from the event log.
function backfill() {
  const firstOf = type => new Map(db.prepare("SELECT player_id, MIN(at) AS at FROM events WHERE type = ? GROUP BY player_id").all(type).map(r => [r.player_id, r.at]));
  const catDone = new Map(db.prepare("SELECT player_id, MIN(at) AS at FROM events WHERE type = 'mission_done' AND data LIKE '%\"lostcat\"%' GROUP BY player_id").all().map(r => [r.player_id, r.at]));
  const exDone = new Map(db.prepare("SELECT player_id, MIN(at) AS at FROM events WHERE type = 'mission_done' AND data LIKE '%\"exchange\"%' GROUP BY player_id").all().map(r => [r.player_id, r.at]));
  const sources = { firststep: firstOf("task_complete"), settled: firstOf("first_week_done"), catfriend: catDone, exchange: exDone, trader: firstOf("photocard_trade") };
  let fixed = 0;
  for (const p of allPlayers()) {
    const badges = new Set(p.badges || []);
    const dates = { ...(p.badgeDates || {}) };
    for (const [id, map] of Object.entries(sources)) if (map.has(p.id)) badges.add(id);
    // (finished the cat rescue but the event is missing: the saved mission still says so)
    if (p.missions?.lostcat?.status === "done") badges.add("catfriend");
    if ((p.history || []).length) badges.add("firststep");
    for (const id of badges) if (!dates[id]) dates[id] = sources[id]?.get(p.id) || (id === "catfriend" ? p.missions?.lostcat?.at : null) || p.history?.[0]?.at || Date.now();
    const changed = badges.size !== (p.badges || []).length || Object.keys(dates).length !== Object.keys(p.badgeDates || {}).length;
    if (changed) { updatePlayer(p.id, { badges: [...badges], badgeDates: dates }); fixed++; }
  }
  if (fixed) console.log(`[badges] filled in badges and dates for ${fixed} player(s)`);
}
backfill();
